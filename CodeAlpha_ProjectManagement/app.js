// app.js
require('dotenv').config();

const path = require('path');
const http = require('http');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const morgan = require('morgan');
const helmet = require('helmet');
const methodOverride = require('method-override');
const expressLayouts = require('express-ejs-layouts');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const registerSockets = require('./sockets');

// ---- Connect to MongoDB ----
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.SOCKET_CORS_ORIGIN || '*' },
});

// ---- View Engine ----
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/app');

// ---- Core Middleware ----
app.use(
  helmet({
    contentSecurityPolicy: false, // keep simple for CDN-based Bootstrap/Chart.js during dev
  })
);
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  methodOverride((req) => {
    if (req.body && typeof req.body === 'object' && '_method' in req.body) {
      const method = req.body._method;
      delete req.body._method;
      return method;
    }
    if (req.query && '_method' in req.query) {
      return req.query._method;
    }
    return undefined;
  })
);
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---- Sessions ----
app.use(
  session({
    name: process.env.SESSION_NAME || 'taskflow.sid',
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGO_URI,
      collectionName: 'sessions',
    }),
    cookie: {
      maxAge: parseInt(process.env.SESSION_MAX_AGE, 10) || 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
    },
  })
);

app.use(flash());

// ---- Globals available to all EJS views ----
app.use((req, res, next) => {
  res.locals.appName = process.env.APP_NAME || 'TaskFlow';
  res.locals.currentUser = null; // overwritten by ensureAuthenticated once logged in
  res.locals.successMessages = req.flash('success');
  res.locals.errorMessages = req.flash('error');
  res.locals.currentPath = req.path;
  next();
});

// ---- Make io accessible in controllers via req.app.get('io') ----
app.set('io', io);
registerSockets(io);

// ---- Routes ----
app.use('/', require('./routes/indexRoutes'));
app.use('/auth', require('./routes/authRoutes'));
app.use('/dashboard', require('./routes/dashboardRoutes'));
app.use('/projects', require('./routes/projectRoutes'));
app.use('/tasks', require('./routes/taskRoutes'));
app.use('/comments', require('./routes/commentRoutes'));
app.use('/notifications', require('./routes/notificationRoutes'));
app.use('/team', require('./routes/teamRoutes'));
app.use('/search', require('./routes/searchRoutes'));
app.use('/calendar', require('./routes/calendarRoutes'));
app.use('/profile', require('./routes/profileRoutes'));
app.use('/admin', require('./routes/adminRoutes'));

// ---- Error Handling (must be last) ----
app.use(notFound);
app.use(errorHandler);

// ---- Start Server ----
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 ${process.env.APP_NAME || 'TaskFlow'} running at http://localhost:${PORT}`);
  console.log(`🌱 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = { app, server, io };
