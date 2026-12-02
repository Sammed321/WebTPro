import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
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

seedDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'CareerPath AI API',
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
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error. Please try again.' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`CareerPath AI API listening on http://localhost:${PORT}`);
  });
}

export { app };
export default app;
