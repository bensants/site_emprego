import mongoose from 'mongoose';
import User from '../models/User.js';

// Lista explícita: só estes campos saem na API pública (RNF-01).
const CAMPOS_PUBLICOS =
  'nome nomeComercial telefone profissao bio categoria bairro cidade estado mediaAvaliacoes';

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