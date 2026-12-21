import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Oportunidade from '../models/Oportunidade.js';
import { getJwtSecret, getJwtExpiresIn } from '../config/jwt.js';
import { normalizarCnpj } from '../utils/validarCnpj.js';
import { validarDadosFiscais } from '../utils/validarDadosFiscais.js';
import { validarFotoPerfil } from '../utils/validarFotoPerfil.js';

// Tipos de conta que podem ser escolhidos no cadastro público.
// O tipo 'admin' só pode ser criado por seed ou direto no banco.
const TIPOS_PUBLICOS = ['candidato', 'empresa', 'prestador'];
const VERSAO_TERMOS_ATUAL = '1.0';

const generateToken = (userId) => {
  // Lido via helper na hora do uso para respeitar variáveis carregadas pelo dotenv
  return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn: getJwtExpiresIn() });
};

export const register = async (req, res) => {
  try {
    const {
      nome,
      email,
      senha,
      tipo,
      telefone,
      endereco,
      bairro,
      cep,
      cidade,
      estado,
      profissao,
      organizacao,
      bio,
      coordenadas,
      aceiteTermos,
      versaoTermos,
    } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ message: 'Nome, e-mail e senha são obrigatórios.' });
    }

    if (typeof nome !== 'string' || typeof email !== 'string' || typeof senha !== 'string') {
      return res.status(400).json({ message: 'Nome, e-mail e senha devem ser texto válido.' });
    }

    if (aceiteTermos !== true) {
      return res.status(400).json({
        message: 'É obrigatório aceitar os Termos de Uso e a Política de Privacidade (LGPD).',
      });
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
      aceiteTermosEm: new Date(),
      versaoTermos:
        typeof versaoTermos === 'string' && versaoTermos.trim()
          ? versaoTermos.trim()
          : VERSAO_TERMOS_ATUAL,
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Cadastro realizado com sucesso!',
      token,
      user,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Dados inválidos no cadastro.' });
    }
    console.error('Erro no registro:', error);
    res.status(500).json({ message: 'Erro interno ao cadastrar usuário.' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ message: 'Informe o e-mail e a senha.' });
    }

    if (typeof email !== 'string' || typeof senha !== 'string') {
      return res.status(400).json({ message: 'E-mail e senha devem ser texto válido.' });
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
    res.status(500).json({ message: 'Erro interno ao autenticar usuário.' });
  }
};

export const getMe = async (req, res) => {
  try {
    const usuario = await User.findById(req.user._id).select(
      '+cnpj +regimeTributario -senha -cpfParticular -enderecoParticular -registroMEI'
    );
    if (!usuario) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }
    res.json(usuario);
  } catch (error) {
    console.error('Erro ao obter dados do usuário:', error);
    res.status(500).json({ message: 'Erro interno ao obter dados do usuário.' });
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
      'fotoPerfil',
      'visivelNoCatalogo', // Interruptor LGPD (RF-05)
      'cnpj',
      'regimeTributario',
    ];

    const atualizacoes = {};
    const remocoes = {};

    for (const campo of camposPermitidos) {
      if (req.body[campo] !== undefined) {
        if (campo === 'visivelNoCatalogo') {
          if (typeof req.body[campo] !== 'boolean') {
            return res.status(400).json({ message: 'visivelNoCatalogo deve ser booleano.' });
          }
        } else if (typeof req.body[campo] !== 'string') {
          return res.status(400).json({ message: `O campo ${campo} deve ser texto válido.` });
        }
        atualizacoes[campo] = req.body[campo];
      }
    }

    if (req.body.fotoPerfil !== undefined) {
      const { valido: fotoValida, mensagem: mensagemFoto } = validarFotoPerfil(req.body.fotoPerfil);
      if (!fotoValida) {
        return res.status(400).json({ message: mensagemFoto });
      }
    }

    const enviouCnpj = req.body.cnpj !== undefined;
    const enviouRegime = req.body.regimeTributario !== undefined;

    if (enviouCnpj || enviouRegime) {
      let cnpjBase = enviouCnpj ? req.body.cnpj : undefined;
      let regimeBase = enviouRegime ? req.body.regimeTributario : undefined;

      if (!enviouCnpj || !enviouRegime) {
        const usuarioAtual = await User.findById(req.user._id).select('+cnpj +regimeTributario');
        if (!enviouCnpj) cnpjBase = usuarioAtual?.cnpj ?? '';
        if (!enviouRegime) regimeBase = usuarioAtual?.regimeTributario ?? '';
      }

      const cnpjNormalizado = normalizarCnpj(cnpjBase ?? '');
      const regimeLimpo = typeof regimeBase === 'string' ? regimeBase.trim() : regimeBase;

      const { valido, mensagem } = validarDadosFiscais({
        cnpj: regimeLimpo === 'SEM_CNPJ' && !enviouCnpj ? '' : cnpjBase,
        regimeTributario: regimeLimpo,
      });

      if (!valido) {
        return res.status(400).json({ message: mensagem });
      }

      if (enviouCnpj || regimeLimpo === 'SEM_CNPJ') {
        atualizacoes.cnpj = regimeLimpo === 'SEM_CNPJ' ? '' : cnpjNormalizado;
      }

      if (enviouRegime) {
        if (regimeLimpo === '') {
          delete atualizacoes.regimeTributario;
          remocoes.regimeTributario = '';
        } else {
          atualizacoes.regimeTributario = regimeLimpo;
        }
      }
    }

    const updateQuery = { $set: atualizacoes };
    if (Object.keys(remocoes).length > 0) {
      updateQuery.$unset = remocoes;
    }

    const usuarioAtualizado = await User.findByIdAndUpdate(
      req.user._id,
      updateQuery,
      { new: true, runValidators: true }
    ).select('+cnpj +regimeTributario -senha -cpfParticular -enderecoParticular -registroMEI');

    return res.status(200).json({
      message: 'Perfil atualizado com sucesso.',
      user: usuarioAtualizado,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: 'Dados inválidos ao atualizar perfil.' });
    }
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ message: 'Erro interno ao atualizar dados do perfil.' });
  }
};

export const deleteMe = async (req, res) => {
  try {
    const oportunidadesResult = await Oportunidade.deleteMany({ usuario_id: req.user._id });
    const usuarioRemovido = await User.findByIdAndDelete(req.user._id);

    if (!usuarioRemovido) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    return res.status(200).json({
      message: 'Conta e oportunidades associadas excluídas com sucesso conforme Art. 18 da LGPD.',
      oportunidadesRemovidas: oportunidadesResult?.deletedCount ?? 0,
    });
  } catch (error) {
    console.error('Erro ao excluir conta:', error);
    return res.status(500).json({ message: 'Erro interno ao excluir conta.' });
  }
};
