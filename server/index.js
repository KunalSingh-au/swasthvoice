import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.js';

const api = createApi();
const port = Number(process.env.PORT || 3000);
// Local only by default, so others on the network cannot spend your voice credits.
const host = process.env.HOST || '127.0.0.1';
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const app = express();
app.use((req, res, next) => (req.path.startsWith('/api/') ? api(req, res, next) : next()));
app.use(express.static(dist));
app.use((_req, res) => {
  const index = path.join(dist, 'index.html');
  if (fs.existsSync(index)) return res.sendFile(index);
  res.status(404).send('Build the app first with npm run build.');
});
app.listen(port, host, () => console.log(`SwasthVoice is running at http://localhost:${port}`));
