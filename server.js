const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'supersecretkey',
  resave: false,
  saveUninitialized: true
}));

// Dummy user database
const users = [
  { username: 'admin', password: 'admin123', role: 'admin' },
  { username: 'editor', password: 'editor123', role: 'editor' },
  { username: 'viewer', password: 'viewer123', role: 'viewer' },
  { username: 'user', password: 'user123', role: 'user' }
];

// Simple in-memory storage for vehicles
let vehicles = [];

// Middleware: Require Login
function isAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  return res.redirect('/login.html'); // Redirect to login page
}

// Middleware: Role Check
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (req.session.user && allowedRoles.includes(req.session.user.role)) {
      return next();
    }
    return res.status(403).json({ message: 'Access denied' });
  };
}

// Login endpoint
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (user) {
    req.session.user = user;
    return res.json({ message: 'Login successful', role: user.role });
  }
  res.status(401).json({ message: 'Invalid credentials' });
});

// Logout endpoint
app.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out' });
});

// ADMIN ONLY - Add vehicle
app.post('/api/admin/add', isAuthenticated, authorizeRoles('admin'), (req, res) => {
  vehicles.push(req.body);
  res.json({ message: 'Vehicle added' });
});

// ADMIN ONLY - List vehicles
app.get('/api/admin/list', isAuthenticated, authorizeRoles('admin'), (req, res) => {
  res.json(vehicles);
});

// Serve admin dashboard
app.get('/admin', isAuthenticated, authorizeRoles('admin'), (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Serve editor dashboard
app.get('/editor', isAuthenticated, authorizeRoles('editor'), (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'editor.html'));
});

// Default route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 fallback
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
