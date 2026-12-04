const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const pool = require('./db');
const MySQLStore = require('express-mysql-session')(session);

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  throw new Error('SESSION_SECRET must be set in the backend environment.');
}

const allowedOrigins = (process.env.FRONTEND_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();
app.set('trust proxy', 1);

const sessionStore = process.env.NODE_ENV === 'production'
  ? new MySQLStore({
    clearExpired: true,
    checkExpirationInterval: 1000 * 60 * 15,
    expiration: 1000 * 60 * 60 * 24,
    createDatabaseTable: true
  }, pool)
  : undefined;

// Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session Configuration
const sessionOptions = {
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24, // 24 hours
    httpOnly: true,
    sameSite: process.env.SESSION_COOKIE_SAME_SITE || 'lax',
    secure: process.env.NODE_ENV === 'production'
  }
};

if (sessionStore) {
  sessionOptions.store = sessionStore;
}

app.use(session(sessionOptions));

app.get('/health', (req, res) => {
  res.json({
    message: 'Inventory System API',
    status: 'running',
    version: '1.0.0'
  });
});

// Routes
app.use('/api/users', require('./routes/users'));
app.use('/api/products', require('./routes/products'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/admin', require('./routes/admin'));

const frontendDist = path.join(__dirname, 'frontend', 'dist');
app.use(express.static(frontendDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(frontendDist, 'index.html'), (error) => {
    if (error) next();
  });
});

// 404 error handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Route not found',
    code: 404
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
    code: 500
  });
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  const startServer = async () => {
    if (sessionStore) {
      await sessionStore.onReady();
    }

    app.listen(PORT, () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  };

  startServer().catch((error) => {
    console.error('Server startup failed:', error);
    process.exit(1);
  });
}
