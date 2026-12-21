import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';

import { getJwtSecret } from './config/jwt.js';
import authRoutes from './routes/authRoutes.js';
import prestadorRoutes from './routes/prestadorRoutes.js';
import oportunidadeRoutes from './routes/oportunidadeRoutes.js';

// Falha imediatamente na inicialização se JWT_SECRET não estiver configurado
getJwtSecret();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017/obidos-connect';

// Confia no primeiro proxy reverso (Render / Nginx) para leitura correta de IP no rate limit
app.set('trust proxy', 1);

// Cabeçalhos de segurança HTTP
app.use(helmet());

// Configuração de CORS com whitelist estrita via variável de ambiente
const allowedOrigins = CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter((origin) => Boolean(origin) && origin !== '*');

app.use(
  cors({
    origin: (origin, callback) => {
      // Requisições sem Origin (healthcheck, curl, apps nativos) são permitidas
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
    },
    credentials: true,
    exposedHeaders: ['X-Total-Count', 'X-Total-Pages', 'X-Page'],
  })
);

app.use(compression());
app.use(express.json({ limit: '512kb' }));

// Rate limiting para rotas críticas de autenticação
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Muitas tentativas de autenticação. Tente novamente em alguns minutos.' },
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ==========================================
// HEALTHCHECK NATIVO (DOCKER / KUBERNETES)
// ==========================================
app.get(['/api/health', '/health'], (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  const statusCode = isDbConnected ? 200 : 503;

  res.status(statusCode).json({
    status: isDbConnected ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: isDbConnected ? 'conectado' : 'desconectado',
  });
});

// ==========================================
// ROTAS DA APLICAÇÃO
// ==========================================
app.use('/api/auth', authRoutes);
app.use('/api/prestadores', prestadorRoutes);
app.use('/api/oportunidades', oportunidadeRoutes);

app.use((req, res) => {
  return res.status(404).json({ message: 'Rota não encontrada.' });
});

app.use((err, req, res, next) => {
  if (err?.message === 'CORS_ORIGIN_NOT_ALLOWED') {
    return res.status(403).json({ message: 'Origem não permitida pela política de CORS.' });
  }
  console.error('Erro não tratado:', err);
  return res.status(500).json({ message: 'Erro interno do servidor.' });
});

// ==========================================
// INICIALIZAÇÃO DO SERVIDOR E BANCO
// ==========================================
if (process.env.NODE_ENV !== 'test') {
  // 1. Inicia o servidor HTTP imediatamente para atender ao healthcheck do Docker
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor Óbidos Conect rodando na porta ${PORT}`);
    console.log(`🌐 Healthcheck ativo em: http://localhost:${PORT}/api/health`);
  });

  // 2. Conecta ao MongoDB de forma assíncrona
  mongoose
    .connect(MONGODB_URI)
    .then(() => {
      console.log('✅ Conexão com MongoDB estabelecida com sucesso!');
      console.log('🍃Banco do servidor:', mongoose.connection.host, mongoose.connection.name);
    })
    .catch((err) => {
      console.error('❌ Aviso: Falha ao conectar ao MongoDB:', err.message);
    });
}

export default app;
