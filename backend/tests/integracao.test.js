import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo_integracao_jest_2026_sem_vazamento';
delete process.env.JWT_EXPIRES_IN;

const { default: app } = await import('../src/server.js');
const { default: User } = await import('../src/models/User.js');
const { default: Oportunidade } = await import('../src/models/Oportunidade.js');

let mongoServer;

describe('Testes de Integração Reais (MongoMemoryServer + Mongoose + Bcrypt)', () => {
  jest.setTimeout(60000);

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Oportunidade.deleteMany({})]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  test('GET /api/health retorna 200 com MongoDB conectado e headers do helmet', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('conectado');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
  });

  test('Cadastro faz hash real com bcrypt, omite campos sensíveis (toJSON) e bloqueia duplicados/admin/no-string', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nome: 'Maria Eletricista',
      email: 'MARIA@obidos.com',
      senha: 'segredo123',
      tipo: 'prestador',
      telefone: '93991234567',
      bairro: 'Centro',
      aceiteTermos: true,
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('maria@obidos.com');
    expect(res.body.user.senha).toBeUndefined();
    expect(res.body.user.cpfParticular).toBeUndefined();
    expect(res.body.user.enderecoParticular).toBeUndefined();
    expect(res.body.user.registroMEI).toBeUndefined();

    const userNoBanco = await User.findById(res.body.user._id);
    expect(userNoBanco.senha).not.toBe('segredo123');
    expect(userNoBanco.senha).toMatch(/^\$2[aby]\$/);

    const resDuplicado = await request(app).post('/api/auth/register').send({
      nome: 'Outra',
      email: 'maria@obidos.com',
      senha: 'segredo123',
      aceiteTermos: true,
    });
    expect(resDuplicado.status).toBe(409);

    const resAdmin = await request(app).post('/api/auth/register').send({
      nome: 'Admin',
      email: 'admin@obidos.com',
      senha: 'segredo123',
      tipo: 'admin',
      aceiteTermos: true,
    });
    expect(resAdmin.status).toBe(400);

    const resCurta = await request(app).post('/api/auth/register').send({
      nome: 'Curta',
      email: 'curta@obidos.com',
      senha: '123',
      aceiteTermos: true,
    });
    expect(resCurta.status).toBe(400);

    const resInjection = await request(app).post('/api/auth/register').send({
      nome: 'Invalido',
      email: { $ne: '' },
      senha: 'segredo123',
      aceiteTermos: true,
    });
    expect(resInjection.status).toBe(400);
  });

  test('Login valida bcrypt, rejeita senha errada (401), conta inativa (403) e payload não-string (400)', async () => {
    await User.create({
      nome: 'João Teste',
      email: 'joao@obidos.com',
      senha: 'minhasenha',
      tipo: 'prestador',
      aceiteTermosEm: new Date(),
      versaoTermos: '1.0',
      ativo: true,
    });

    const resOk = await request(app).post('/api/auth/login').send({
      email: 'joao@obidos.com',
      senha: 'minhasenha',
    });
    expect(resOk.status).toBe(200);
    const decoded = jwt.decode(resOk.body.token);
    expect(decoded.exp - decoded.iat).toBe(8 * 3600);
    expect(resOk.body.user.senha).toBeUndefined();

    const resErrada = await request(app).post('/api/auth/login').send({
      email: 'joao@obidos.com',
      senha: 'errada',
    });
    expect(resErrada.status).toBe(401);

    const resInjection = await request(app).post('/api/auth/login').send({
      email: { $gt: '' },
      senha: 'minhasenha',
    });
    expect(resInjection.status).toBe(400);

    await User.updateOne({ email: 'joao@obidos.com' }, { ativo: false });
    const resInativo = await request(app).post('/api/auth/login').send({
      email: 'joao@obidos.com',
      senha: 'minhasenha',
    });
    expect(resInativo.status).toBe(403);
  });

  test('GET/PUT /api/auth/me + visibilidade LGPD no catálogo /api/prestadores e /:id (RNF-01 e RF-05)', async () => {
    const prestador = await User.create({
      nome: 'Pedro Refrigeração',
      email: 'pedro@obidos.com',
      senha: 'senha123',
      tipo: 'prestador',
      nomeComercial: 'Frio Norte',
      telefone: '93991112233',
      bairro: 'Santa Terezinha',
      categoria: 'Reparos Técnicos e Instalações Mecânicas',
      cpfParticular: '11122233344',
      enderecoParticular: 'Rua Privada 99',
      registroMEI: '12.345.678/0001-90',
      visivelNoCatalogo: true,
      aceiteTermosEm: new Date(),
      versaoTermos: '1.0',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'pedro@obidos.com',
      senha: 'senha123',
    });
    const token = loginRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.cpfParticular).toBeUndefined();
    expect(meRes.body.enderecoParticular).toBeUndefined();
    expect(meRes.body.senha).toBeUndefined();

    const listaPublica = await request(app).get('/api/prestadores?bairro=Santa');
    expect(listaPublica.status).toBe(200);
    expect(listaPublica.body).toHaveLength(1);
    expect(listaPublica.body[0].cpfParticular).toBeUndefined();
    expect(listaPublica.body[0].enderecoParticular).toBeUndefined();
    expect(listaPublica.body[0].email).toBeUndefined();
    expect(listaPublica.body[0].senha).toBeUndefined();

    const detalhePublico = await request(app).get(`/api/prestadores/${prestador._id}`);
    expect(detalhePublico.status).toBe(200);
    expect(detalhePublico.body.nomeComercial).toBe('Frio Norte');
    expect(detalhePublico.body.cpfParticular).toBeUndefined();

    // Tenta escalar tipo/mediaAvaliacoes e pausar visibilidade
    const updateRes = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nomeComercial: 'Frio Norte Climatização',
        visivelNoCatalogo: false,
        tipo: 'admin',
        mediaAvaliacoes: 5.0,
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user.nomeComercial).toBe('Frio Norte Climatização');
    expect(updateRes.body.user.visivelNoCatalogo).toBe(false);
    expect(updateRes.body.user.tipo).toBe('prestador');
    expect(updateRes.body.user.mediaAvaliacoes).toBeNull();

    const listaOculta = await request(app).get('/api/prestadores');
    expect(listaOculta.status).toBe(200);
    expect(listaOculta.body).toHaveLength(0);

    const detalheOculto = await request(app).get(`/api/prestadores/${prestador._id}`);
    expect(detalheOculto.status).toBe(404);
  });

  test('GET /api/oportunidades filtra por bairro/categoria/search e bloqueia operador NoSQL (?tipo[$ne]=...)', async () => {
    const autor = await User.create({
      nome: 'Carlos Tomador',
      email: 'carlos@obidos.com',
      senha: 'senha123',
      tipo: 'empresa',
      aceiteTermosEm: new Date(),
      versaoTermos: '1.0',
    });

    const op = await Oportunidade.create({
      titulo: 'Pintura de Fachada',
      descricao: 'Preciso de pintor experiente',
      categoria: 'Obras, Reformas e Manutenção Residencial',
      bairro: 'Fátima',
      tipo: 'servico',
      usuario_id: autor._id,
    });

    await Oportunidade.create({
      titulo: 'Frete para Porto',
      descricao: 'Mudança rápida',
      categoria: 'Fretes, Mudanças e Transporte Municipal',
      bairro: 'Centro',
      tipo: 'freelance',
      usuario_id: autor._id,
    });

    const resBairro = await request(app).get('/api/oportunidades?bairro=Fátima&page=1&limit=10');
    expect(resBairro.status).toBe(200);
    expect(resBairro.body.data).toHaveLength(1);
    expect(resBairro.body.data[0].titulo).toBe('Pintura de Fachada');
    expect(resBairro.body.pagination.total).toBe(1);

    const resNoSql = await request(app).get('/api/oportunidades?tipo[$ne]=servico');
    expect(resNoSql.status).toBe(400);

    const resById = await request(app).get(`/api/oportunidades/${op._id}`);
    expect(resById.status).toBe(200);
    expect(resById.body.titulo).toBe('Pintura de Fachada');

    const resInvalidId = await request(app).get('/api/oportunidades/invalido');
    expect(resInvalidId.status).toBe(400);
  });

  test('DELETE /api/auth/me remove usuário e apenas suas próprias oportunidades em cascata no MongoDB', async () => {
    const dono = await User.create({
      nome: 'Dono',
      email: 'dono@obidos.com',
      senha: 'senha123',
      tipo: 'prestador',
      aceiteTermosEm: new Date(),
      versaoTermos: '1.0',
    });
    const outro = await User.create({
      nome: 'Outro',
      email: 'outro@obidos.com',
      senha: 'senha123',
      tipo: 'empresa',
      aceiteTermosEm: new Date(),
      versaoTermos: '1.0',
    });

    await Oportunidade.create({ titulo: 'Op Dono 1', usuario_id: dono._id });
    await Oportunidade.create({ titulo: 'Op Dono 2', usuario_id: dono._id });
    await Oportunidade.create({ titulo: 'Op Outro', usuario_id: outro._id });

    const loginDono = await request(app).post('/api/auth/login').send({
      email: 'dono@obidos.com',
      senha: 'senha123',
    });

    const delRes = await request(app)
      .delete('/api/auth/me')
      .set('Authorization', `Bearer ${loginDono.body.token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.oportunidadesRemovidas).toBe(2);

    expect(await User.findById(dono._id)).toBeNull();
    expect(await Oportunidade.find({ usuario_id: dono._id })).toHaveLength(0);
    expect(await Oportunidade.find({ usuario_id: outro._id })).toHaveLength(1);

    const meDepois = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginDono.body.token}`);
    expect(meDepois.status).toBe(401);
  });
});
