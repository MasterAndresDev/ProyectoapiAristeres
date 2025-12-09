// ============================================================
//  API con Express + Swagger UI + OpenAPI Validator
//  CRUD completo de usuarios en memoria
//  PUT para actualizar usuarios
// ============================================================

const express = require('express');
const app = express();
const port = 3000;

const YAML = require('yamljs');
const swaggerui = require('swagger-ui-express');
const { middleware: openapivalidator } = require('express-openapi-validator');

// Cargar documento OpenAPI en memoria
const swaggerDocument = YAML.load('./openapi.yaml');

// Middleware para parsear JSON
app.use(express.json());

// ------------------------------------------------------------
// Swagger UI (se carga antes que el validador)
// ------------------------------------------------------------
app.use('/docs', swaggerui.serve, swaggerui.setup(swaggerDocument));

// ------------------------------------------------------------
// OpenAPI Validator (valida requests y responses)
// ------------------------------------------------------------
app.use(
  openapivalidator({
    apiSpec: swaggerDocument, // Ahora usa el documento cargado, no una ruta
    validateRequests: true,
    validateResponses: true,
    ignorePaths: /\/docs\/.*/, // Ignorar la documentación
  })
);

// ------------------------------------------------------------
// Manejo centralizado de errores del validador
// ------------------------------------------------------------
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({
    message: err.message,
    errors: err.errors,
  });
});

// ------------------------------------------------------------
// Rutas simples (coinciden con OpenAPI)
// ------------------------------------------------------------

app.get('/hello', (req, res) => {
  res.json({ message: 'Hello, World!' });
});

app.get('/bye', (req, res) => {
  res.json({ message: 'Goodbye!' });
});

// ------------------------------------------------------------
// Almacenamiento en memoria (simulación de BD)
// ------------------------------------------------------------

let users = [
  { id: 1, name: 'Juan Pérez', email: 'juan@example.com', age: 25 },
  { id: 2, name: 'María García', email: 'maria@example.com', age: 30 },
];

let nextId = 3;

// ------------------------------------------------------------
// GET /users  → Obtener lista de usuarios (JSON o texto)
// ------------------------------------------------------------

app.get('/users', (req, res) => {
  const { format } = req.query;

  // Respuesta en texto plano
  if (format === 'text') {
    const textResponse = users
      .map(
        u =>
          `ID: ${u.id}\nNombre: ${u.name}\nEmail: ${u.email}\nEdad: ${
            u.age || 'N/A'
          }`
      )
      .join('\n\n');

    return res.type('text/plain').send(textResponse);
  }

  // Respuesta en JSON
  res.json(users);
});

// ------------------------------------------------------------
// POST /users  → Crear un usuario nuevo
// ------------------------------------------------------------

app.post('/users', (req, res) => {
  const { name, email, age } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Faltan datos requeridos', code: 400 });
  }

  const emailExists = users.find(u => u.email === email);
  if (emailExists) {
    return res
      .status(400)
      .json({ error: 'El email ya está registrado', code: 400 });
  }

  const newUser = { id: nextId++, name, email, age };
  users.push(newUser);

  res.status(201).json(newUser);
});

// ------------------------------------------------------------
// GET /users/:id  → Buscar usuario por ID (JSON o texto)
// ------------------------------------------------------------

app.get('/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const { format } = req.query;

  if (isNaN(userId) || userId < 1) {
    return res.status(400).json({ error: 'ID de usuario inválido', code: 400 });
  }

  const user = users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'Usuario no encontrado', code: 404 });
  }

  // Respuesta en texto plano
  if (format === 'text') {
    const textResponse = `ID: ${user.id}\nNombre: ${user.name}\nEmail: ${user.email}\nEdad: ${user.age || 'N/A'}`;
    return res.type('text/plain').send(textResponse);
  }

  res.json(user);
});

// ------------------------------------------------------------
// PUT /users/:id  → Actualizar usuario por ID (recurso completo)
// ------------------------------------------------------------

app.put('/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const { name, email, age } = req.body;

  if (isNaN(userId) || userId < 1) {
    return res.status(400).json({ error: 'ID de usuario inválido', code: 400 });
  }

  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'Usuario no encontrado', code: 404 });
  }

  // Validación
  if (!name || !email) {
    return res.status(400).json({ error: 'Faltan datos requeridos', code: 400 });
  }

  const emailExists = users.find(u => u.email === email && u.id !== userId);
  if (emailExists) {
    return res.status(400).json({
      error: 'El email ya está registrado por otro usuario',
      code: 400,
    });
  }

  const updatedUser = { id: userId, name, email, age };
  users[userIndex] = updatedUser;

  res.json(updatedUser);
});

// ------------------------------------------------------------
// Iniciar el servidor
// ------------------------------------------------------------
app.listen(port, () => {
  console.log(`API escuchando en http://localhost:${port}`);
});
