import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import adminRouter from './routes/admin.js';

const app = express();
const allowedOrigins = (process.env.WEB_ORIGIN || 'http://localhost:5173').split(',').map((item) => item.trim());

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'AlumniConnect Admin API' }));
app.use('/api/admin', adminRouter);

app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  const status = error?.status || 500;
  res.status(status).json({ message: error?.message || 'Unexpected server error.' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, '0.0.0.0', () => {
  console.log(`AlumniConnect Admin API listening on http://localhost:${port}/api`);
});
