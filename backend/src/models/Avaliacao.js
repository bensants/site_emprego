import mongoose from 'mongoose';

const AvaliacaoSchema = new mongoose.Schema(
  {
    prestador_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    avaliador_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    nota: {
      type: Number,
      required: [true, 'A nota é obrigatória'],
      min: [1, 'A nota mínima é 1 estrela'],
      max: [5, 'A nota máxima é 5 estrelas'],
      validate: {
        validator: Number.isInteger,
        message: 'A nota deve ser um número inteiro de 1 a 5.',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Um usuário avalia cada prestador uma única vez (novas submissões atualizam a nota)
AvaliacaoSchema.index({ prestador_id: 1, avaliador_id: 1 }, { unique: true });

export default mongoose.model('Avaliacao', AvaliacaoSchema);
