import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { getPersistenceInfo } from './db/adapter.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/auth.js';
import rolesRoutes from './routes/roles.js';
import assessmentRoutes from './routes/assessment.js';
import roadmapRoutes from './routes/roadmap.js';
import resourcesRoutes from './routes/resources.js';
import projectsRoutes from './routes/projects.js';
import internshipRoutes from './routes/internship.js';
import dashboardRoutes from './routes/dashboard.js';
import skillsRoutes from './routes/skills.js';
import plannerRoutes from './routes/planner.js';
import mentorRoutes from './routes/mentor.js';
import engagementRoutes from './routes/engagement.js';
import arenaRoutes from './routes/arena.js';
import careerToolsRoutes from './routes/careerTools.js';

let initPromise = null;
export function ensureInitialized() {
  if (!initPromise) {
    initPromise = seedDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

// Ensure schema & reference seed data are ready before handling any API request (safe for Vercel serverless cold starts)
app.use('/api', async (_req, _res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (_req, res) => {
  const persistence = getPersistenceInfo();
  res.json({
    status: 'ok',
    service: 'CareerPath AI API',
    persistence,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/assessment', assessmentRoutes);
app.use('/api/roadmap', roadmapRoutes);
app.use('/api/resources', resourcesRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/internship', internshipRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/planner', plannerRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/engagement', engagementRoutes);
app.use('/api/arena', arenaRoutes);
app.use('/api/career', careerToolsRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve built Vite SPA in standalone Node production (outside Vercel)
const distDir = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  if (err?.message === 'Origin not allowed by CORS policy') {
    return res.status(403).json({ error: err.message });
  }
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error. Please try again.' });
});

if (!process.env.VERCEL && process.env.DISABLE_AUTO_LISTEN !== '1') {
  ensureInitialized()
    .then(() => {
      app.listen(PORT, () => {
        const info = getPersistenceInfo();
        console.log(`CareerPath AI API listening on http://localhost:${PORT} [${info.engine}]`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize database:', err);
      process.exit(1);
    });
}

export { app };
export default app;
