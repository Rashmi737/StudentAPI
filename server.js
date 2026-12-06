require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const { seedDatabase } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Trust reverse proxy (Vercel, Render, etc.) for accurate rate-limit client IPs
app.set('trust proxy', 1);

// Security headers (B6)
// Allow HTTP on localhost while keeping Helmet protections intact
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'upgrade-insecure-requests': null,
      },
    },
  })
);

// CORS & body parsing (B1)
app.use(cors());
app.use(express.json({ limit: '10kb' }));

// Prevent NoSQL operator injection (B6)
app.use(mongoSanitize());

// Request logging (B1)
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rate limiting (B6)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many API requests from this IP. Please try again after 15 minutes.',
  },
});

const authStrictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});

// Serverless-safe cached Mongoose connection + one-time cold-start seeding
let cached = global.__mongooseConnCache;
if (!cached) {
  cached = global.__mongooseConnCache = {
    conn: null,
    promise: null,
    memoryServer: null,
  };
}

let seededOnColdStart = false;

async function ensureSeeded() {
  if (seededOnColdStart) return;
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const seedResult = await seedDatabase();
    console.log(
      `Auto-seeded database: ${seedResult.usersCreated} users, ${seedResult.studentsCreated} students.`
    );
  }
  seededOnColdStart = true;
}

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    await ensureSeeded();
    return mongoose.connection;
  }

  if (!cached.promise) {
    cached.promise = (async () => {
      let mongoUri = process.env.MONGODB_URI;

      if (!mongoUri) {
        if (NODE_ENV !== 'development') {
          throw new Error(
            'Database configuration error: MONGODB_URI environment variable is missing in production.'
          );
        }
        const { MongoMemoryServer } = require('mongodb-memory-server');
        cached.memoryServer = await MongoMemoryServer.create();
        mongoUri = cached.memoryServer.getUri();
        console.log('Development mode: using in-memory MongoDB instance.');
      }

      if (!process.env.JWT_SECRET && NODE_ENV === 'development') {
        process.env.JWT_SECRET = 'dev_fallback_jwt_secret_change_in_prod';
      }

      await mongoose.connect(mongoUri);
      await ensureSeeded();
      return mongoose.connection;
    })().catch((err) => {
      cached.promise = null;
      throw err;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

async function ensureDatabaseMiddleware(_req, res, next) {
  try {
    await connectDatabase();
    return next();
  } catch (err) {
    console.error('Database connection error:', err.message);
    return res.status(500).json({
      success: false,
      message: err.message || 'Database connection failed.',
    });
  }
}

app.use('/health', ensureDatabaseMiddleware);
app.use('/api', ensureDatabaseMiddleware);

app.use('/api', apiLimiter);
app.use('/api/auth/login', authStrictLimiter);
app.use('/api/auth/register', authStrictLimiter);

// Health check (B1)
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);

// Unknown /api routes -> 404 JSON (B1)
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Serve React frontend in non-Vercel production (B1)
if (NODE_ENV === 'production' && !process.env.VERCEL) {
  const clientDistPath = path.join(__dirname, 'client', 'dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }
}

// Central error-handling middleware (B1 + B2)
app.use((err, _req, res, _next) => {
  // Duplicate-key error (MongoDB 11000) -> 409
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}. That ${field} is already in use.`,
    });
  }

  // Mongoose ValidationError -> 400
  if (err && err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Validation failed.',
      errors: messages,
    });
  }

  // Mongoose CastError (bad ObjectId) -> 400
  if (err && err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format.`,
    });
  }

  // Malformed JSON payload -> 400
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload.',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

async function startServer() {
  try {
    await connectDatabase();
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await mongoose.disconnect();
        if (cached.memoryServer) {
          await cached.memoryServer.stop();
        }
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
