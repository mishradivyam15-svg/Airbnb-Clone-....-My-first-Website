// Load environment variables first
require('dotenv').config();

// Core Module
const path = require('path');

// External Modules
const express = require('express');
const session = require('express-session');
const MongoDBStore = require('connect-mongodb-session')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const flash = require('connect-flash');
const { default: mongoose } = require('mongoose');

// Local Modules
const storeRouter = require('./routes/storeRouter');
const hostRouter = require('./routes/hostRouter');
const authRouter = require('./routes/authRouter');
const adminRouter = require('./routes/adminRouter');
const rootDir = require('./utils/pathUtil');
const errorsController = require('./controllers/errors');
const seedAdmin = require('./utils/seedAdmin');
const User = require('./models/user');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: 'Too many requests, please try again later.'
});
app.use('/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many login attempts.' }));
app.use(limiter);

// Sanitize MongoDB queries
app.use(mongoSanitize());

// View engine
app.set('view engine', 'ejs');
app.set('views', 'views');

// Session store
const DB_PATH = process.env.DB_URI;
const store = new MongoDBStore({
  uri: DB_PATH,
  collection: 'sessions'
});

store.on('error', (error) => {
  console.error('Session store error:', error);
});

// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret-key',
  resave: false,
  saveUninitialized: false,
  store: store,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  }
}));

// Flash messages
app.use(flash());

// Global middleware: load user from session + set template variables
app.use(async (req, res, next) => {
  try {
    if (req.session && req.session.userId) {
      const user = await User.findById(req.session.userId);
      if (user && !user.isBanned) {
        req.user = user;
        req.isLoggedIn = true;
      } else if (user && user.isBanned) {
        req.session.destroy();
        return res.redirect('/login');
      } else {
        req.user = null;
        req.isLoggedIn = false;
      }
    } else {
      req.user = null;
      req.isLoggedIn = false;
    }

    // Make these available in all templates
    res.locals.isLoggedIn = req.isLoggedIn || false;
    res.locals.user = req.user || null;
    res.locals.successMessage = req.flash('success')[0] || null;
    res.locals.errorMessage = req.flash('error')[0] || null;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    next();
  }
});

// Static files
app.use(express.static(path.join(rootDir, 'public')));

// Routes
app.use(authRouter);
app.use(storeRouter);
app.use('/host', hostRouter);
app.use('/admin', adminRouter);

// Error handling
app.use(errorsController.pageNotFound);
app.use(errorsController.serverError);

// Start server
const PORT = process.env.PORT || 3007;

mongoose.connect(DB_PATH).then(async () => {
  console.log('✅ Connected to MongoDB');

  // Seed admin account
  await seedAdmin();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('❌ MongoDB connection error:', err);
});