// server.js
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;
const VEHICLE_FILE = path.join(__dirname, 'vehicles.json');

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'replace-this-with-a-secure-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 60 * 60 * 1000 } // 1 hour
}));

// Hardcoded users (demo). Replace with DB later.
const users = [
  { username: 'admin', password: 'admin123', role: 'admin' },
  { username: 'editor', password: 'editor123', role: 'editor' },
  { username: 'viewer', password: 'viewer123', role: 'viewer' },
  { username: 'user', password: 'user123', role: 'user' }
];

// Helper to load / save vehicles (persisted)
function loadVehicles() {
  if (!fs.existsSync(VEHICLE_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(VEHICLE_FILE, 'utf8'));
  } catch (e) {
    console.error('Error reading vehicles.json', e);
    return [];
  }
}
function saveVehicles(list) {
  fs.writeFileSync(VEHICLE_FILE, JSON.stringify(list, null, 2));
}

// Ensure vehicles.json exists
if (!fs.existsSync(VEHICLE_FILE)) {
  saveVehicles([]);
}

// Authentication & RBAC middleware
function isLoggedIn(req, res, next) {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ message: 'Not authenticated' });
}
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) return res.status(401).json({ message: 'Not authenticated' });
    if (!allowedRoles.includes(req.session.user.role)) return res.status(403).json({ message: 'Forbidden' });
    next();
  };
}

// ---------- Routes ----------

// POST /login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.json({ success: false, message: 'Invalid credentials' });

  req.session.user = { username: user.username, role: user.role };
  res.json({ success: true, username: user.username, role: user.role });
});

// GET /logout
app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login.html');
  });
});

// GET /api/userinfo  -> returns current logged-in user (for frontend)
app.get('/api/userinfo', (req, res) => {
  if (!req.session || !req.session.user) return res.status(401).json({ message: 'Not authenticated' });
  res.json({ username: req.session.user.username, role: req.session.user.role });
});

/*
 Vehicle APIs:
 - GET /api/admin/list            -> any logged-in user (shows vehicles)
 - POST /api/admin/add            -> admin only
 - PUT  /api/admin/edit/:idx      -> admin or editor (edit by index id)
 - DELETE /api/admin/delete/:idx  -> admin only
*/

// GET list (all logged-in can view)
app.get('/api/admin/list', isLoggedIn, (req, res) => {
  const vehicles = loadVehicles();
  res.json(vehicles);
});

// ADD vehicle (admin only)
app.post('/api/admin/add', isLoggedIn, requireRole('admin'), (req, res) => {
  const vehicles = loadVehicles();
  const newV = {
    mode: req.body.mode || 'bus',
    route: req.body.route || '',
    departure_time: req.body.departure_time || '',
    date: req.body.date || '',
    total_seats: Number(req.body.total_seats) || 0,
    booked_seats: Number(req.body.booked_seats) || 0
  };
  vehicles.push(newV);
  saveVehicles(vehicles);
  res.json({ success: true, vehicle: newV });
});

// EDIT vehicle (admin, editor)
app.put('/api/admin/edit/:idx', isLoggedIn, requireRole('admin', 'editor'), (req, res) => {
  const idx = Number(req.params.idx);
  const vehicles = loadVehicles();
  if (isNaN(idx) || idx < 0 || idx >= vehicles.length) return res.status(404).json({ message: 'Not found' });

  const v = vehicles[idx];
  // Update allowed fields
  v.mode = req.body.mode ?? v.mode;
  v.route = req.body.route ?? v.route;
  v.departure_time = req.body.departure_time ?? v.departure_time;
  v.date = req.body.date ?? v.date;
  v.total_seats = Number(req.body.total_seats ?? v.total_seats);
  v.booked_seats = Number(req.body.booked_seats ?? v.booked_seats);

  vehicles[idx] = v;
  saveVehicles(vehicles);
  res.json({ success: true, vehicle: v });
});

// DELETE vehicle (admin only)
app.delete('/api/admin/delete/:idx', isLoggedIn, requireRole('admin'), (req, res) => {
  const idx = Number(req.params.idx);
  const vehicles = loadVehicles();
  if (isNaN(idx) || idx < 0 || idx >= vehicles.length) return res.status(404).json({ message: 'Not found' });

  const removed = vehicles.splice(idx, 1);
  saveVehicles(vehicles);
  res.json({ success: true, removed });
});

// For convenience: route /dashboard -> serve role-appropriate page
app.get('/dashboard', isLoggedIn, (req, res) => {
  const role = req.session.user.role;
  if (role === 'admin') return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  if (role === 'editor') return res.sendFile(path.join(__dirname, 'public', 'editor.html'));
  if (role === 'viewer') return res.sendFile(path.join(__dirname, 'public', 'viewer.html'));
  // fallback - normal user redirect to home
  return res.redirect('/');
});

// Fallback: root serves index.html from public/ automatically by express.static

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
