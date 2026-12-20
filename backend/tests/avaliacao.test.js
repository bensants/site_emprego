import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const TEST_SECRET = 'segredo_teste_avaliacao_2026_sem_vazamento';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = TEST_SECRET;

const PRESTADOR_ID = '64b079bc54fe7ee8a8a2da01';
const AVALIADOR_ID = '64b079bc54fe7ee8a8a2da02';

const usuariosMock = new Map([
  [PRESTADOR_ID, { _id: PRESTADOR_ID, nome: 'João Eletricista', ativo: true, tipo: 'prestador' }],
  [AVALIADOR_ID, { _id: AVALIADOR_ID, nome: 'Maria Cliente', ativo: true, tipo: 'candidato' }],
]);

const mockUserFindById = jest.fn((id) => ({
  select: jest.fn().mockResolvedValue(usuariosMock.get(String(id)) || null),
}));
const mockFindOneSelect = jest.fn();
const mockUserFindOne = jest.fn(() => ({ select: mockFindOneSelect }));
const mockUserFindByIdAndUpdate = jest.fn();
const mockUserCountDocuments = jest.fn();
const mockLean = jest.fn();
const mockLimit = jest.fn(() => ({ lean: mockLean }));
const mockSkip = jest.fn(() => ({ limit: mockLimit }));
const mockSort = jest.fn(() => ({ skip: mockSkip }));
const mockListSelect = jest.fn(() => ({ sort: mockSort }));
const mockUserFind = jest.fn(() => ({ select: mockListSelect }));

class MockUser {}
MockUser.findById = mockUserFindById;
MockUser.findOne = mockUserFindOne;
MockUser.findByIdAndUpdate = mockUserFindByIdAndUpdate;
MockUser.countDocuments = mockUserCountDocuments;
MockUser.find = mockUserFind;

const mockAvaliacaoFindOneAndUpdate = jest.fn();
const mockAvaliacaoAggregate = jest.fn();

class MockAvaliacao {}
MockAvaliacao.findOneAndUpdate = mockAvaliacaoFindOneAndUpdate;
MockAvaliacao.aggregate = mockAvaliacaoAggregate;

await jest.unstable_mockModule('../src/models/User.js', () => ({ default: MockUser }));
await jest.unstable_mockModule('../src/models/Avaliacao.js', () => ({ default: MockAvaliacao }));

const { default: app } = await import('../src/server.js');
const tokenAvaliador = jwt.sign({ id: AVALIADOR_ID }, TEST_SECRET, { expiresIn: '8h' });
const tokenPrestador = jwt.sign({ id: PRESTADOR_ID }, TEST_SECRET, { expiresIn: '8h' });

describe('Avaliação de Prestadores por Estrelas (sem comentários)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('POST /api/prestadores/:id/avaliar sem token retorna 401', async () => {
    const res = await request(app)
      .post(`/api/prestadores/${PRESTADOR_ID}/avaliar`)
      .send({ nota: 5 });

    expect(res.status).toBe(401);
  });

  test('rejeita ID inválido com 400', async () => {
    const res = await request(app)
      .post('/api/prestadores/id-invalido/avaliar')
      .set('Authorization', `Bearer ${tokenAvaliador}`)
      .send({ nota: 5 });

    expect(res.status).toBe(400);
  });

  test.each([0, 6, 3.5, '5', null])('rejeita nota inválida (%p) com 400', async (notaInvalida) => {
    const res = await request(app)
      .post(`/api/prestadores/${PRESTADOR_ID}/avaliar`)
      .set('Authorization', `Bearer ${tokenAvaliador}`)
      .send({ nota: notaInvalida });

    expect(res.status).toBe(400);
    expect(mockAvaliacaoFindOneAndUpdate).not.toHaveBeenCalled();
  });

  test('bloqueia autoavaliação com 400', async () => {
    const res = await request(app)
      .post(`/api/prestadores/${PRESTADOR_ID}/avaliar`)
      .set('Authorization', `Bearer ${tokenPrestador}`)
      .send({ nota: 5 });

    expect(res.status).toBe(400);
    expect(mockAvaliacaoFindOneAndUpdate).not.toHaveBeenCalled();
  });

  test('retorna 404 quando prestador não existe ou está oculto', async () => {
    mockFindOneSelect.mockResolvedValue(null);

    const res = await request(app)
      .post(`/api/prestadores/${PRESTADOR_ID}/avaliar`)
      .set('Authorization', `Bearer ${tokenAvaliador}`)
      .send({ nota: 4 });

    expect(res.status).toBe(404);
    expect(mockAvaliacaoFindOneAndUpdate).not.toHaveBeenCalled();
  });

  test('registra avaliação válida (200), faz upsert e recalcula média arredondada', async () => {
    mockFindOneSelect.mockResolvedValue({ _id: PRESTADOR_ID });
    mockAvaliacaoFindOneAndUpdate.mockResolvedValue({ _id: 'av1', nota: 5 });
    mockAvaliacaoAggregate.mockResolvedValue([{ _id: PRESTADOR_ID, media: 4.6666, total: 3 }]);
    mockUserFindByIdAndUpdate.mockResolvedValue({ _id: PRESTADOR_ID });

    const res = await request(app)
      .post(`/api/prestadores/${PRESTADOR_ID}/avaliar`)
      .set('Authorization', `Bearer ${tokenAvaliador}`)
      .send({ nota: 5 });

    expect(res.status).toBe(200);
    expect(res.body.mediaAvaliacoes).toBe(4.7);
    expect(res.body.totalAvaliacoes).toBe(3);
    expect(res.body.suaNota).toBe(5);

    expect(mockAvaliacaoFindOneAndUpdate).toHaveBeenCalledWith(
      { prestador_id: PRESTADOR_ID, avaliador_id: AVALIADOR_ID },
      { $set: { nota: 5 } },
      { upsert: true, new: true, runValidators: true }
    );
    expect(mockUserFindByIdAndUpdate).toHaveBeenCalledWith(PRESTADOR_ID, {
      $set: { mediaAvaliacoes: 4.7, totalAvaliacoes: 3 },
    });
  });

  test('GET /api/prestadores retorna mediaAvaliacoes e totalAvaliacoes sem expor avaliador_id', async () => {
    mockUserCountDocuments.mockResolvedValue(1);
    mockLean.mockResolvedValue([
      {
        _id: PRESTADOR_ID,
        nome: 'João Eletricista',
        mediaAvaliacoes: 4.7,
        totalAvaliacoes: 3,
      },
    ]);

    const res = await request(app).get('/api/prestadores');

    expect(res.status).toBe(200);
    const camposSelecionados = mockListSelect.mock.calls[0][0];
    expect(camposSelecionados).toContain('mediaAvaliacoes');
    expect(camposSelecionados).toContain('totalAvaliacoes');
    expect(camposSelecionados).not.toContain('avaliador_id');
    expect(res.body[0]).not.toHaveProperty('avaliador_id');
  });
});
