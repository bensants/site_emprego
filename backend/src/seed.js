// backend/src/seed.js
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/obidos-connect';

async function seedDatabase() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('🍃Banco do seed:', mongoose.connection.host, mongoose.connection.name);
    console.log('🔄 Conectado ao MongoDB para execução do Seed...');

    await User.deleteMany({});
    console.log('🧹 Base antiga limpa.');

    const senhaHash = '123456'; // o hash é feito pelo pre('save') do model
    const agora = new Date();

    await User.create([
      {
        nome: 'João da Silva Picanço',
        email: 'joao.eletricista@email.com',
        senha: senhaHash,
        tipo: 'prestador',
        nomeComercial: 'Silva Reparos e Instalações Elétricas',
        telefone: '93991234567',
        cidade: 'Óbidos',
        estado: 'PA',
        bairro: 'Centro',
        profissao: 'Eletricista Predial',
        categoria: 'Obras, Reformas e Manutenção Residencial',
        bio: 'Eletricista predial com mais de 10 anos de experiência. Troca de quadros, instalações residenciais e conserto de chuveiros.',
        visivelNoCatalogo: true,
        mediaAvaliacoes: 4.9,
        aceiteTermosEm: agora,
        versaoTermos: '1.0',
      },
      {
        nome: 'Maria Raimunda Santos',
        email: 'maria.refrigeracao@email.com',
        senha: senhaHash,
        tipo: 'prestador',
        nomeComercial: 'Norte Clima - Refrigeração',
        telefone: '93998765432',
        cidade: 'Óbidos',
        estado: 'PA',
        bairro: 'Santa Terezinha',
        profissao: 'Técnica em Refrigeração',
        categoria: 'Reparos Técnicos e Instalações Mecânicas',
        bio: 'Manutenção preventiva e corretiva, higienização e instalação de ar split e refrigeradores.',
        visivelNoCatalogo: true,
        mediaAvaliacoes: 5.0,
        aceiteTermosEm: agora,
        versaoTermos: '1.0',
      },
      {
        nome: 'Sebastião Freire',
        email: 'sebastiao.fretes@email.com',
        senha: senhaHash,
        tipo: 'prestador',
        nomeComercial: 'Tião Fretes e Pequenas Mudanças',
        telefone: '93984001122',
        cidade: 'Óbidos',
        estado: 'PA',
        bairro: 'São Francisco',
        profissao: 'Transportador Autônomo',
        categoria: 'Fretes, Mudanças e Transporte Municipal',
        bio: 'Fretes urbanos rápidos em Óbidos e pequenas mudanças com picape e carretinha.',
        visivelNoCatalogo: true,
        mediaAvaliacoes: 4.7,
        aceiteTermosEm: agora,
        versaoTermos: '1.0',
      },
       {
        nome: 'José da Silva',
        email: 'jose.cliente@email.com',
        senha: senhaHash,
        tipo: 'prestador',
        nomeComercial: 'Zinho maquinário e serviços',
        telefone: '93984998877',
        cidade: 'Óbidos',
        estado: 'PA',
        bairro: 'Centro',
        profissao: 'Mecanico',
        categoria: 'Mecanico, manutenção',
        bio: 'Mecanico de maquinas pesadas, manutenção de maquinas pesadas',
        visivelNoCatalogo: true,
        mediaAvaliacoes: 4.7,
        aceiteTermosEm: agora,
        versaoTermos: '1.0',
      },
      {
        nome: 'Carlos Eduardo Mendes',
        email: 'carlos.cliente@email.com',
        senha: senhaHash,
        tipo: 'empresa',
        telefone: '93991112233',
        cidade: 'Óbidos',
        estado: 'PA',
        bairro: 'Fátima',
        aceiteTermosEm: agora,
        versaoTermos: '1.0',
      },
    ]);

    console.log('✅ Base populada com prestadores ficticios.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro no Seed:', error);
    process.exit(1);
  }
}

seedDatabase();
