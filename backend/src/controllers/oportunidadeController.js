import mongoose from 'mongoose';
import Oportunidade from '../models/Oportunidade.js';
import { escapeRegex } from '../utils/sanitize.js';

const CAMPOS_PERMITIDOS = [
  'titulo',
  'descricao',
  'tipo',
  'categoria',
  'orcamentoPrevisto',
  'salario',
  'bairro',
  'localizacao',
  'status',
  'contatoPreferencial',
];

const extrairCamposPermitidos = (body = {}) => {
  const resultado = {};
  for (const campo of CAMPOS_PERMITIDOS) {
    if (body[campo] !== undefined) {
      resultado[campo] = body[campo];
    }
  }
  return resultado;
};

const isOwner = (oportunidade, userId) =>
  Boolean(oportunidade?.usuario_id && userId && String(oportunidade.usuario_id) === String(userId));

const TIPOS_VALIDOS = ['freelance', 'servico', 'emprego', 'projeto'];

const asString = (valor) => (typeof valor === 'string' ? valor.trim() : '');

export const getAll = async (req, res) => {
  try {
    const { search, tipo, categoria, bairro, page, limit } = req.query;
    const filter = {};

    const searchStr = asString(search);
    if (search !== undefined && typeof search !== 'string') {
      return res.status(400).json({ message: 'Parâmetro de busca inválido.' });
    }
    if (searchStr) {
      const sanitized = escapeRegex(searchStr);
      filter.$or = [
        { titulo: { $regex: sanitized, $options: 'i' } },
        { descricao: { $regex: sanitized, $options: 'i' } },
        { categoria: { $regex: sanitized, $options: 'i' } },
        { bairro: { $regex: sanitized, $options: 'i' } },
      ];
    }

    if (tipo !== undefined) {
      if (typeof tipo !== 'string') {
        return res.status(400).json({ message: 'Parâmetro tipo inválido.' });
      }
      const tipoStr = tipo.trim();
      if (tipoStr && tipoStr !== 'todos') {
        if (!TIPOS_VALIDOS.includes(tipoStr)) {
          return res.status(400).json({ message: 'Tipo de oportunidade inválido.' });
        }
        filter.tipo = tipoStr;
      }
    }

    if (categoria !== undefined) {
      if (typeof categoria !== 'string') {
        return res.status(400).json({ message: 'Parâmetro categoria inválido.' });
      }
      const categoriaStr = categoria.trim();
      if (categoriaStr && categoriaStr !== 'todas' && categoriaStr !== 'Todas') {
        filter.categoria = { $regex: escapeRegex(categoriaStr), $options: 'i' };
      }
    }

    if (bairro !== undefined) {
      if (typeof bairro !== 'string') {
        return res.status(400).json({ message: 'Parâmetro bairro inválido.' });
      }
      const bairroStr = bairro.trim();
      if (bairroStr && bairroStr !== 'todos' && bairroStr !== 'Todos') {
        filter.bairro = { $regex: escapeRegex(bairroStr), $options: 'i' };
      }
    }

    // Se parâmetros de paginação forem passados
    if (page || limit) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
      const skip = (pageNum - 1) * limitNum;

      const [total, items] = await Promise.all([
        Oportunidade.countDocuments(filter),
        Oportunidade.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      ]);

      return res.json({
        data: items,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    }

    const oportunidades = await Oportunidade.find(filter).sort({ createdAt: -1 });
    res.json(oportunidades);
  } catch (error) {
    console.error('Erro ao listar oportunidades:', error);
    res.status(500).json({ message: 'Erro interno ao listar oportunidades.' });
  }
};

export const getById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID de oportunidade inválido.' });
    }

    const oportunidade = await Oportunidade.findById(req.params.id);
    if (!oportunidade) {
      return res.status(404).json({ message: 'Oportunidade não encontrada' });
    }
    res.json(oportunidade);
  } catch (error) {
    console.error('Erro ao buscar oportunidade:', error);
    res.status(500).json({ message: 'Erro interno ao buscar oportunidade.' });
  }
};

export const create = async (req, res) => {
  try {
    const dados = extrairCamposPermitidos(req.body);
    dados.usuario_id = req.user._id;

    const oportunidade = new Oportunidade(dados);
    const saved = await oportunidade.save();
    res.status(201).json(saved);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: 'Dados inválidos para criar oportunidade.' });
    }
    console.error('Erro ao criar oportunidade:', error);
    res.status(500).json({ message: 'Erro interno ao criar oportunidade.' });
  }
};

export const update = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID de oportunidade inválido.' });
    }

    const oportunidade = await Oportunidade.findById(req.params.id);
    if (!oportunidade) {
      return res.status(404).json({ message: 'Oportunidade não encontrada' });
    }

    if (!isOwner(oportunidade, req.user._id)) {
      return res.status(403).json({ message: 'Acesso negado. Você só pode alterar oportunidades criadas por você.' });
    }

    const atualizacoes = extrairCamposPermitidos(req.body);
    const updated = await Oportunidade.findByIdAndUpdate(
      req.params.id,
      { $set: atualizacoes },
      { new: true, runValidators: true }
    );
    res.json(updated);
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: 'Dados inválidos para atualizar oportunidade.' });
    }
    console.error('Erro ao atualizar oportunidade:', error);
    res.status(500).json({ message: 'Erro interno ao atualizar oportunidade.' });
  }
};

export const remove = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID de oportunidade inválido.' });
    }

    const oportunidade = await Oportunidade.findById(req.params.id);
    if (!oportunidade) {
      return res.status(404).json({ message: 'Oportunidade não encontrada' });
    }

    if (!isOwner(oportunidade, req.user._id)) {
      return res.status(403).json({ message: 'Acesso negado. Você só pode remover oportunidades criadas por você.' });
    }

    await Oportunidade.findByIdAndDelete(req.params.id);
    res.json({ message: 'Oportunidade removida com sucesso', id: req.params.id });
  } catch (error) {
    console.error('Erro ao remover oportunidade:', error);
    res.status(500).json({ message: 'Erro interno ao remover oportunidade.' });
  }
};
