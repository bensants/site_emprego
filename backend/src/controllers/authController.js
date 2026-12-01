import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'obidos_connect_secret_key_2026_jwt_token_auth';
const JWT_EXPIRES_IN = '7d';

// Tipos de conta que podem ser escolhidos no cadastro público.
// O tipo 'admin' só pode ser criado por seed ou direto no banco.
const TIPOS_PUBLICOS = ['candidato', 'empresa', 'prestador'];

const generateToken = (userId) => {
  // Lido na hora do uso (e não no topo do arquivo) para garantir que o dotenv
  // já carregou o .env, mesmo com os imports do ES Modules sendo executados antes.
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET não definido nas variáveis de ambiente.');
  }
  return jwt.sign({ id: userId }, secret, { expiresIn: JWT_EXPIRES_IN });
};

export const register = async (req, res) => {
  try {
    const { nome, email, senha, tipo, telefone, endereco, bairro, cep, cidade, estado, profissao, organizacao, bio, coordenadas } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ message: 'Nome, e-mail e senha são obrigatórios.' });
    }

    if (tipo !== undefined && !TIPOS_PUBLICOS.includes(tipo)) {
      return res.status(400).json({ message: 'Tipo de conta inválido.' });
    }

    const emailNormalizado = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: emailNormalizado });
    if (existingUser) {
      return res.status(409).json({ message: 'Já existe uma conta cadastrada com este e-mail.' });
    }

    const user = new User({
      nome,
      email: emailNormalizado,
      senha,
      tipo: tipo || 'candidato',
      telefone: telefone || '',
      endereco: endereco || '',
      bairro: bairro || '',
      cep: cep || '',
      cidade: cidade || 'Óbidos',
      estado: estado || 'PA',
      profissao: profissao || '',
      organizacao: organizacao || '',
      bio: bio || '',
      coordenadas: coordenadas || undefined,
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Cadastro realizado com sucesso!',
      token,
      user,
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    res.status(500).json({ message: 'Erro ao cadastrar usuário', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ message: 'Informe o e-mail e a senha.' });
    }

    const emailNormalizado = email.toLowerCase().trim();
    const user = await User.findOne({ email: emailNormalizado });

    if (!user) {
      return res.status(401).json({ message: 'Credenciais inválidas. Verifique seu e-mail e senha.' });
    }

    const isMatch = await user.compararSenha(senha);
    if (!isMatch) {
      return res.status(401).json({ message: 'Credenciais inválidas. Verifique seu e-mail e senha.' });
    }

    if (!user.ativo) {
      return res.status(403).json({ message: 'Sua conta está desativada. Entre em contato com o suporte.' });
    }

    const token = generateToken(user._id);

    res.json({
      message: 'Login realizado com sucesso!',
      token,
      user,
    });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ message: 'Erro ao autenticar usuário', error: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    res.json(req.user);
  } catch (error) {
    res.status(500).json({ message: 'Erro ao obter dados do usuário', error: error.message });
  }
};

// backend/src/controllers/authController.js - Função updateMe
export const updateMe = async (req, res) => {
  try {
    const camposPermitidos = [
      'nome',
      'telefone',
      'bairro',
      'profissao',
      'nomeComercial',
      'categoria',
      'bio',
      'visivelNoCatalogo', // Interruptor LGPD (RF-05)
    ];

    const atualizacoes = {};
    for (const campo of camposPermitidos) {
      if (req.body[campo] !== undefined) {
        atualizacoes[campo] = req.body[campo];
      }
    }

    const usuarioAtualizado = await User.findByIdAndUpdate(
      req.user._id,
      { $set: atualizacoes },
      { new: true, runValidators: true }
    ).select('-senha -cpfParticular -enderecoParticular -registroMEI');

    return res.status(200).json({
      message: 'Perfil atualizado com sucesso.',
      user: usuarioAtualizado,
    });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ message: 'Erro ao atualizar dados do perfil.', error: error.message });
  }
};
