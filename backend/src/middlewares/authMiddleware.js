import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/jwt.js';

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.split(' ')[1];
};

const verifyActiveUser = async (token) => {
  const decoded = jwt.verify(token, getJwtSecret());
  const user = await User.findById(decoded.id).select('-senha');
  if (!user || !user.ativo) {
    return null;
  }
  return user;
};

export const requireAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Acesso não autorizado. Faça login para continuar.' });
    }

    const user = await verifyActiveUser(token);
    if (!user) {
      return res.status(401).json({ message: 'Usuário inválido ou inativo.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Sessão expirada. Faça login novamente.' });
    }
    return res.status(401).json({ message: 'Token de autenticação inválido.' });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (token) {
      const user = await verifyActiveUser(token);
      if (user) {
        req.user = user;
      }
    }
  } catch {
    // Token ausente ou inválido não bloqueia rota opcional
  }
  next();
};
