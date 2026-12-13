import { jest } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.resolve(__dirname, '../src/server.js');

const TEST_SECRET = 'segredo_teste_jest_2026_sem_vazamento';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = TEST_SECRET;
delete process.env.JWT_EXPIRES_IN;

const OWNER_ID = '64b079bc54fe7ee8a8a2da01';
const OTHER_ID = '64b079bc54fe7ee8a8a2da02';
const OP_ID = '64b079bc54fe7ee8a8a2da10';

const usuariosMock = new Map([
  [OWNER_ID, { _id: OWNER_ID, nome: 'Autor Teste', email: 'autor@obidos.com', ativo: true, tipo: 'prestador' }],
  [OTHER_ID, { _id: OTHER_ID, nome: 'Outro Teste', email: 'outro@obidos.com', ativo: true, tipo: 'empresa' }],
]);

const savedUsers = [];
const mockUserFindOne = jest.fn();
const mockUserFindById = jest.fn((id) => ({
  select: jest.fn().mockResolvedValue(usuariosMock.get(String(id)) || null),
}));
const mockUserFindByIdAndDelete = jest.fn();
const mockUserCountDocuments = jest.fn();
const mockLean = jest.fn();
const mockLimit = jest.fn(() => ({ lean: mockLean }));
const mockSkip = jest.fn(() => ({ limit: mockLimit }));
const mockSort = jest.fn(() => ({ skip: mockSkip }));
const mockSelect = jest.fn(() => ({ sort: mockSort }));
const mockUserFind = jest.fn(() => ({ select: mockSelect }));

class MockUser {
  constructor(data) {
    Object.assign(this, data);
    this._id = OWNER_ID;
    this.save = jest.fn().mockImplementation(async () => {
      savedUsers.push(this);
      return this;
    });
  }
}
MockUser.findOne = mockUserFindOne;
MockUser.findById = mockUserFindById;
MockUser.findByIdAndDelete = mockUserFindByIdAndDelete;
MockUser.countDocuments = mockUserCountDocuments;
MockUser.find = mockUserFind;

const mockOpFindById = jest.fn();
const mockOpFindByIdAndUpdate = jest.fn();
const mockOpFindByIdAndDelete = jest.fn();
const mockOpDeleteMany = jest.fn();

class MockOportunidade {
  constructor(data) {
    Object.assign(this, data);
    this._id = OP_ID;
    this.save = jest.fn().mockResolvedValue(this);
  }
}
MockOportunidade.findById = mockOpFindById;
MockOportunidade.findByIdAndUpdate = mockOpFindByIdAndUpdate;
MockOportunidade.findByIdAndDelete = mockOpFindByIdAndDelete;
MockOportunidade.deleteMany = mockOpDeleteMany;

await jest.unstable_mockModule('../src/models/User.js', () => ({ default: MockUser }));
await jest.unstable_mockModule('../src/models/Oportunidade.js', () => ({ default: MockOportunidade }));

const { default: app } = await import('../src/server.js');

const tokenOwner = jwt.sign({ id: OWNER_ID }, TEST_SECRET, { expiresIn: '8h' });
const tokenOther = jwt.sign({ id: OTHER_ID }, TEST_SECRET, { expiresIn: '8h' });

describe('Itens 1, 2 e 3 - Segurança, JWT e LGPD', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    savedUsers.length = 0;
    delete process.env.JWT_EXPIRES_IN;
  });

  describe('Item 1 - Autenticação e ownership em /api/oportunidades', () => {
    test('POST /api/oportunidades sem token retorna 401', async () => {
      const res = await request(app)
        .post('/api/oportunidades')
        .send({ titulo: 'Serviço Elétrico' });

      expect(res.status).toBe(401);
    });

    test('POST /api/oportunidades autenticado cria com usuario_id do token (ignora spoofing)', async () => {
      const res = await request(app)
        .post('/api/oportunidades')
        .set('Authorization', `Bearer ${tokenOwner}`)
        .send({ titulo: 'Serviço Elétrico', usuario_id: OTHER_ID });

      expect(res.status).toBe(201);
      expect(res.body.usuario_id).toBe(OWNER_ID);
    });

    test('PUT /api/oportunidades/:id sem token retorna 401', async () => {
      const res = await request(app)
        .put(`/api/oportunidades/${OP_ID}`)
        .send({ descricao: 'Nova descrição' });

      expect(res.status).toBe(401);
    });

    test('PUT /api/oportunidades/:id por outro usuário retorna 403', async () => {
      mockOpFindById.mockResolvedValue({ _id: OP_ID, usuario_id: OWNER_ID });

      const res = await request(app)
        .put(`/api/oportunidades/${OP_ID}`)
        .set('Authorization', `Bearer ${tokenOther}`)
        .send({ descricao: 'Tentativa indevida' });

      expect(res.status).toBe(403);
      expect(mockOpFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    test('PUT /api/oportunidades/:id pelo dono retorna 200 e não permite alterar usuario_id', async () => {
      mockOpFindById.mockResolvedValue({ _id: OP_ID, usuario_id: OWNER_ID });
      mockOpFindByIdAndUpdate.mockResolvedValue({
        _id: OP_ID,
        usuario_id: OWNER_ID,
        descricao: 'Atualizado',
      });

      const res = await request(app)
        .put(`/api/oportunidades/${OP_ID}`)
        .set('Authorization', `Bearer ${tokenOwner}`)
        .send({ descricao: 'Atualizado', usuario_id: OTHER_ID });

      expect(res.status).toBe(200);
      expect(mockOpFindByIdAndUpdate).toHaveBeenCalledWith(
        OP_ID,
        { $set: { descricao: 'Atualizado' } },
        { new: true, runValidators: true }
      );
    });

    test('PUT /api/oportunidades/:id com ID inválido retorna 400 e inexistente retorna 404', async () => {
      const resInvalido = await request(app)
        .put('/api/oportunidades/id-invalido')
        .set('Authorization', `Bearer ${tokenOwner}`)
        .send({ descricao: 'x' });
      expect(resInvalido.status).toBe(400);

      mockOpFindById.mockResolvedValue(null);
      const resInexistente = await request(app)
        .put(`/api/oportunidades/${OP_ID}`)
        .set('Authorization', `Bearer ${tokenOwner}`)
        .send({ descricao: 'x' });
      expect(resInexistente.status).toBe(404);
    });

    test('DELETE /api/oportunidades/:id sem token -> 401; outro usuário -> 403; dono -> 200', async () => {
      const resSemToken = await request(app).delete(`/api/oportunidades/${OP_ID}`);
      expect(resSemToken.status).toBe(401);

      mockOpFindById.mockResolvedValue({ _id: OP_ID, usuario_id: OWNER_ID });
      const resOutro = await request(app)
        .delete(`/api/oportunidades/${OP_ID}`)
        .set('Authorization', `Bearer ${tokenOther}`);
      expect(resOutro.status).toBe(403);
      expect(mockOpFindByIdAndDelete).not.toHaveBeenCalled();

      mockOpFindByIdAndDelete.mockResolvedValue({ _id: OP_ID });
      const resDono = await request(app)
        .delete(`/api/oportunidades/${OP_ID}`)
        .set('Authorization', `Bearer ${tokenOwner}`);
      expect(resDono.status).toBe(200);
      expect(mockOpFindByIdAndDelete).toHaveBeenCalledWith(OP_ID);
    });
  });

  describe('Item 2 - JWT (8h padrão, JWT_EXPIRES_IN e falha sem JWT_SECRET)', () => {
    test('Rejeita token assinado com o antigo segredo hardcoded', async () => {
      const tokenAntigo = jwt.sign(
        { id: OWNER_ID },
        'obidos_connect_secret_key_2026_jwt_token_auth',
        { expiresIn: '7d' }
      );

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenAntigo}`);

      expect(res.status).toBe(401);
    });

    test('Gera token com expiração padrão de 8h e respeita JWT_EXPIRES_IN', async () => {
      mockUserFindOne.mockResolvedValue({
        _id: OWNER_ID,
        ativo: true,
        compararSenha: jest.fn().mockResolvedValue(true),
      });

      const resDefault = await request(app)
        .post('/api/auth/login')
        .send({ email: 'autor@obidos.com', senha: '123456' });

      expect(resDefault.status).toBe(200);
      const decodedDefault = jwt.decode(resDefault.body.token);
      expect(decodedDefault.exp - decodedDefault.iat).toBe(8 * 3600);

      process.env.JWT_EXPIRES_IN = '2h';
      const resCustom = await request(app)
        .post('/api/auth/login')
        .send({ email: 'autor@obidos.com', senha: '123456' });

      expect(resCustom.status).toBe(200);
      const decodedCustom = jwt.decode(resCustom.body.token);
      expect(decodedCustom.exp - decodedCustom.iat).toBe(2 * 3600);
    });

    test('Servidor falha na inicialização quando JWT_SECRET não está definido', () => {
      const result = spawnSync(process.execPath, [serverPath], {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          DOTENV_CONFIG_PATH: '/dev/null',
          JWT_SECRET: '',
        },
        encoding: 'utf8',
      });

      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('JWT_SECRET não definido');
    });
  });

  describe('Item 3 - Aceite de termos (LGPD) em /api/auth/register', () => {
    test('Rejeita cadastro sem aceiteTermos com status 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          nome: 'Sem Aceite',
          email: 'sem@obidos.com',
          senha: 'senha123',
        });

      expect(res.status).toBe(400);
      expect(savedUsers).toHaveLength(0);
    });

    test('Rejeita cadastro com aceiteTermos: false com status 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          nome: 'Recusado',
          email: 'recusado@obidos.com',
          senha: 'senha123',
          aceiteTermos: false,
        });

      expect(res.status).toBe(400);
      expect(savedUsers).toHaveLength(0);
    });

    test('Aceita cadastro com aceiteTermos: true e grava aceiteTermosEm e versaoTermos', async () => {
      mockUserFindOne.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          nome: 'Novo Prestador',
          email: 'novo@obidos.com',
          senha: 'senha123',
          tipo: 'prestador',
          aceiteTermos: true,
        });

      expect(res.status).toBe(201);
      expect(savedUsers).toHaveLength(1);
      expect(savedUsers[0].aceiteTermosEm).toBeInstanceOf(Date);
      expect(savedUsers[0].versaoTermos).toBe('1.0');
    });
  });

  describe('Itens 4, 6, 8 e 9 - LGPD DELETE, Prestadores paginados, CORS e Compressão', () => {
    test('Item 4: DELETE /api/auth/me exige token (401) e exclui usuário + oportunidades em cascata (200)', async () => {
      const resSemToken = await request(app).delete('/api/auth/me');
      expect(resSemToken.status).toBe(401);

      mockOpDeleteMany.mockResolvedValue({ deletedCount: 2 });
      mockUserFindByIdAndDelete.mockResolvedValue({ _id: OWNER_ID });

      const res = await request(app)
        .delete('/api/auth/me')
        .set('Authorization', `Bearer ${tokenOwner}`);

      expect(res.status).toBe(200);
      expect(mockOpDeleteMany).toHaveBeenCalledWith({ usuario_id: OWNER_ID });
      expect(mockUserFindByIdAndDelete).toHaveBeenCalledWith(OWNER_ID);
      expect(res.body.oportunidadesRemovidas).toBe(2);
    });

    test('Item 6: GET /api/prestadores retorna array, paginação (max 50), sort por nome, escapeRegex e headers', async () => {
      const listaMock = [
        { _id: OWNER_ID, nome: 'Ana', mediaAvaliacoes: null },
        { _id: OTHER_ID, nome: 'Bruno', mediaAvaliacoes: 4.8 },
      ];
      mockUserCountDocuments.mockResolvedValue(42);
      mockLean.mockResolvedValue(listaMock);

      const res = await request(app).get(
        '/api/prestadores?bairro=Centro[1]&categoria=Obras(2)&busca=eletr.*&page=2&limit=999'
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.headers['x-total-count']).toBe('42');
      expect(res.headers['x-total-pages']).toBe('1');
      expect(res.headers['x-page']).toBe('2');
      expect(mockSort).toHaveBeenCalledWith({ nome: 1 });
      expect(mockSkip).toHaveBeenCalledWith(50);
      expect(mockLimit).toHaveBeenCalledWith(50);

      const filtroUsado = mockUserFind.mock.calls[0][0];
      expect(filtroUsado.bairro.source).toContain('Centro\\[1\\]');
      expect(filtroUsado.categoria.source).toContain('Obras\\(2\\)');
      expect(filtroUsado.$or[0].nome.source).toContain('eletr\\.\\*');
    });

    test('Item 8: CORS bloqueia origem fora da whitelist e expõe headers de paginação para origem permitida', async () => {
      mockUserCountDocuments.mockResolvedValue(0);
      mockLean.mockResolvedValue([]);

      const resBloqueada = await request(app)
        .get('/api/prestadores')
        .set('Origin', 'https://origem-nao-autorizada.exemplo');
      expect(resBloqueada.status).toBe(403);
      expect(resBloqueada.headers['access-control-allow-origin']).toBeUndefined();

      const resPermitida = await request(app)
        .get('/api/prestadores')
        .set('Origin', 'http://localhost:5173');
      expect(resPermitida.status).toBe(200);
      expect(resPermitida.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(resPermitida.headers['access-control-expose-headers']).toContain('X-Total-Count');

      const resHealthSemDb = await request(app).get('/api/health');
      expect(resHealthSemDb.status).toBe(503);
      expect(resHealthSemDb.body.database).toBe('desconectado');
    });

    test('Item 9: Compressão gzip aplicada em respostas elegíveis com Accept-Encoding: gzip', async () => {
      const listaGrande = Array.from({ length: 20 }, (_, i) => ({
        _id: `id-${i}`,
        nome: `Prestador Numero ${i}`,
        bio: 'Descrição suficientemente longa para acionar compressão gzip no Express middleware.',
      }));
      mockUserCountDocuments.mockResolvedValue(20);
      mockLean.mockResolvedValue(listaGrande);

      const res = await request(app)
        .get('/api/prestadores')
        .set('Accept-Encoding', 'gzip');

      expect(res.status).toBe(200);
      expect(res.headers['content-encoding']).toBe('gzip');
    });
  });
});
