import 'dotenv/config';
import express    from 'express';
import cors       from 'cors';
import helmet     from 'helmet';
import morgan     from 'morgan';
import rateLimit  from 'express-rate-limit';
import { createServer } from 'http';
import { Server }       from 'socket.io';

import connectDB    from './config/database.js';
import errorHandler from './middleware/errorHandler.js';
import authRoutes      from './routes/v1/auth.js';
import jobRoutes       from './routes/v1/jobs.js';
import resumeRoutes    from './routes/v1/resumes.js';
import shortlistRoutes from './routes/v1/shortlist.js';
import chatRoutes      from './routes/v1/chat.js';
import analyticsRoutes from './routes/v1/analytics.js';


// ─── Connect to MongoDB ───────────────────────────────────────────────────────
await connectDB();

// ─── Express + HTTP Server ───────────────────────────────────────────────────
const app    = express();
const server = createServer(app);

// Support both FRONTEND_URL and CLIENT_URL (legacy)
const ORIGIN = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';

// ─── Socket.io ───────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: ORIGIN, methods: ['GET', 'POST'], credentials: true },
});

// Attach io instance to every request
app.use((req, _res, next) => { req.io = io; next(); });

// ─── Security & Logging ──────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: ORIGIN, credentials: true }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('dev'));

// ─── Rate Limiter ────────────────────────────────────────────────────────────
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests — try again in 15 minutes' },
}));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/v1/auth',      authRoutes);
app.use('/api/v1/jobs',      jobRoutes);
app.use('/api/v1/resumes',   resumeRoutes);
app.use('/api/v1/shortlist', shortlistRoutes);
app.use('/api/v1/chat',      chatRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({
  success:   true,
  status:    'ok',
  service:   'TalentScout API',
  env:       process.env.NODE_ENV || 'development',
  timestamp: new Date().toISOString(),
  uptime:    Math.floor(process.uptime()) + 's',
}));

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({
  success: false,
  message: `Route ${req.method} ${req.originalUrl} not found`,
}));

// ─── Global Error Handler (must be last middleware) ───────────────────────────
app.use(errorHandler);

// ─── Socket.io Events ────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`🔌 Connected : ${socket.id}`);

  socket.on('join-job',  (jobId) => socket.join(`job-${jobId}`));
  socket.on('leave-job', (jobId) => socket.leave(`job-${jobId}`));
  socket.on('disconnect', ()     => console.log(`🔌 Disconnected: ${socket.id}`));
});

// ─── Start ───────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║       TalentScout AI  —  Backend         ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log(`║  🚀  http://localhost:${PORT}               ║`);
  console.log(`║  📋  http://localhost:${PORT}/health         ║`);
  console.log(`║  🤖  Groq AI: ${process.env.GROQ_API_KEY ? '✅ key loaded' : '❌ MISSING KEY'} ║`);
  console.log(`║  🍃  MongoDB: connected                  ║`);
  console.log(`║  🌍  Mode: ${process.env.NODE_ENV || 'development'}                    ║`);
  console.log('╚══════════════════════════════════════════╝');
  console.log('');
});