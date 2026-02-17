import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { requestsRouter } from './routes/requests.js';
import { authRouter } from './routes/auth.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: process.env.FRONTEND_URL || true, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/requests', requestsRouter);

app.use(errorHandler);

const isMain = process.argv[1] && (process.argv[1].endsWith('index.js') || process.argv[1].endsWith('src/index.js'));
if (isMain) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
