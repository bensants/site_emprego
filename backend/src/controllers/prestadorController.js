import mongoose from 'mongoose';
import User from '../models/User.js';
import { escapeRegex } from '../utils/sanitize.js';

// Lista explícita: só estes campos saem na API pública (RNF-01).
const CAMPOS_PUBLICOS =
  'nome nomeComercial telefone profissao bio categoria bairro cidade estado mediaAvaliacoes';

const PAGINA_PADRAO = 1;
const LIMITE_PADRAO = 20;
const LIMITE_MAXIMO = 50;

export const listarPrestadores = async (req, res) => {
  try {
    const { categoria, bairro, busca, page, limit } = req.query;

    const filtro = {
      tipo: 'prestador',
      ativo: true,
      visivelNoCatalogo: true,
    };

    const bairroEscapado = escapeRegex(bairro);
    if (bairroEscapado) {
      filtro.bairro = new RegExp(bairroEscapado, 'i');
    }

    if (categoria && categoria !== 'todas' && categoria !== 'Todas') {
      const categoriaEscapada = escapeRegex(categoria);
      if (categoriaEscapada) {
        filtro.categoria = new RegExp(categoriaEscapada, 'i');
      }
    }

    const buscaEscapada = escapeRegex(busca);
    if (buscaEscapada) {
      const regexBusca = new RegExp(buscaEscapada, 'i');
      filtro.$or = [
        { nome: regexBusca },
        { nomeComercial: regexBusca },
        { bio: regexBusca },
        { profissao: regexBusca },
      ];
    }

    const parsedPage = parseInt(page, 10);
    const pageNum = parsedPage > 0 ? parsedPage : PAGINA_PADRAO;
    const parsedLimit = parseInt(limit, 10);
    const limitNum = parsedLimit > 0 ? Math.min(LIMITE_MAXIMO, parsedLimit) : LIMITE_PADRAO;
    const skip = (pageNum - 1) * limitNum;

    const [total, prestadores] = await Promise.all([
      User.countDocuments(filtro),
      User.find(filtro)
        .select(CAMPOS_PUBLICOS)
        .sort({ nome: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);

    const totalPages = Math.ceil(total / limitNum);

    res.set({
      'X-Total-Count': String(total),
      'X-Total-Pages': String(totalPages),
      'X-Page': String(pageNum),
    });

    return res.status(200).json(prestadores);
  } catch (error) {
    console.error('Erro ao listar prestadores:', error);
    return res.status(500).json({ error: 'Erro interno ao consultar catálogo.' });
  }
};

export const getPrestadorPorId = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'ID inválido.' });
    }

    const prestador = await User.findOne({
      _id: id,
      tipo: 'prestador',
      ativo: true,
      visivelNoCatalogo: true,
    }).select(CAMPOS_PUBLICOS);

    if (!prestador) {
      return res.status(404).json({ message: 'Prestador não encontrado.' });
    }

    res.json(prestador);
  } catch (error) {
    console.error('Erro ao buscar prestador:', error);
    res.status(500).json({ message: 'Erro ao buscar prestador.' });
  }
};