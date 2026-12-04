export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET não definido nas variáveis de ambiente.');
  }
  return secret;
};

export const getJwtExpiresIn = () => process.env.JWT_EXPIRES_IN || '8h';
