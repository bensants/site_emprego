import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { validarCnpj, normalizarCnpj } from '../src/utils/validarCnpj.js';
import { validarDadosFiscais } from '../src/utils/validarDadosFiscais.js';

const TEST_SECRET = 'segredo_teste_nfse_2026_sem_vazamento';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = TEST_SECRET;

const PRESTADOR_ID = '64b079bc54fe7ee8a8a2da01';

const prestadorMock = {
  _id: PRESTADOR_ID,
  nome: 'Maria Silva',
  email: 'maria@obidos.com',
  ativo: true,
  tipo: 'prestador',
  cnpj: '',
  regimeTributario: undefined,
};

const mockUserFindById = jest.fn(() => ({
  select: jest.fn().mockResolvedValue(prestadorMock),
}));

const mockUpdateSelect = jest.fn();
const mockUserFindByIdAndUpdate = jest.fn(() => ({
  select: mockUpdateSelect,
}));

const mockUserCountDocuments = jest.fn();
const mockLean = jest.fn();
const mockLimit = jest.fn(() => ({ lean: mockLean }));
const mockSkip = jest.fn(() => ({ limit: mockLimit }));
const mockSort = jest.fn(() => ({ skip: mockSkip }));
const mockListSelect = jest.fn(() => ({ sort: mockSort }));
const mockUserFind = jest.fn(() => ({ select: mockListSelect }));
const mockFindOneSelect = jest.fn();
const mockUserFindOne = jest.fn(() => ({ select: mockFindOneSelect }));

class MockUser {
  constructor(data) {
    Object.assign(this, data);
  }
}
MockUser.findById = mockUserFindById;
MockUser.findByIdAndUpdate = mockUserFindByIdAndUpdate;
MockUser.countDocuments = mockUserCountDocuments;
MockUser.find = mockUserFind;
MockUser.findOne = mockUserFindOne;

await jest.unstable_mockModule('../src/models/User.js', () => ({ default: MockUser }));

const { default: app } = await import('../src/server.js');
const tokenPrestador = jwt.sign({ id: PRESTADOR_ID }, TEST_SECRET, { expiresIn: '8h' });

describe('Orientação de NFS-e — Validadores, PUT /api/auth/me e LGPD (RNF-01)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validarCnpj', () => {
    test('aceita CNPJ válido sem máscara (11222333000181)', () => {
      expect(validarCnpj('11222333000181')).toBe(true);
    });

    test('aceita CNPJ válido com máscara (11.222.333/0001-81) e normaliza', () => {
      expect(validarCnpj('11.222.333/0001-81')).toBe(true);
      expect(normalizarCnpj('11.222.333/0001-81')).toBe('11222333000181');
    });

    test('rejeita CNPJ com dígito verificador inválido', () => {
      expect(validarCnpj('11222333000182')).toBe(false);
      expect(validarCnpj('11222333000191')).toBe(false);
    });

    test('rejeita sequências repetidas', () => {
      expect(validarCnpj('00000000000000')).toBe(false);
      expect(validarCnpj('11111111111111')).toBe(false);
      expect(validarCnpj('99.999.999/9999-99')).toBe(false);
    });

    test('rejeita tamanho diferente de 14 dígitos ou valor vazio', () => {
      expect(validarCnpj('1122233300018')).toBe(false);
      expect(validarCnpj('112223330001819')).toBe(false);
      expect(validarCnpj('')).toBe(false);
      expect(validarCnpj(null)).toBe(false);
    });
  });

  describe('validarDadosFiscais', () => {
    test('aceita MEI, SIMPLES e OUTRO com CNPJ válido', () => {
      expect(validarDadosFiscais({ regimeTributario: 'MEI', cnpj: '11.222.333/0001-81' }).valido).toBe(true);
      expect(validarDadosFiscais({ regimeTributario: 'SIMPLES', cnpj: '11222333000181' }).valido).toBe(true);
      expect(validarDadosFiscais({ regimeTributario: 'OUTRO', cnpj: '11222333000181' }).valido).toBe(true);
    });

    test('rejeita MEI, SIMPLES e OUTRO sem CNPJ ou com CNPJ inválido', () => {
      expect(validarDadosFiscais({ regimeTributario: 'MEI', cnpj: '' }).valido).toBe(false);
      expect(validarDadosFiscais({ regimeTributario: 'SIMPLES', cnpj: '11222333000199' }).valido).toBe(false);
      expect(validarDadosFiscais({ regimeTributario: 'OUTRO' }).valido).toBe(false);
    });

    test('aceita SEM_CNPJ com cnpj vazio e rejeita com cnpj preenchido', () => {
      expect(validarDadosFiscais({ regimeTributario: 'SEM_CNPJ', cnpj: '' }).valido).toBe(true);
      expect(validarDadosFiscais({ regimeTributario: 'SEM_CNPJ' }).valido).toBe(true);
      expect(validarDadosFiscais({ regimeTributario: 'SEM_CNPJ', cnpj: '11222333000181' }).valido).toBe(false);
    });

    test('rejeita regime fora do enum e CNPJ sem regime', () => {
      expect(validarDadosFiscais({ regimeTributario: 'LUCRO_REAL', cnpj: '11222333000181' }).valido).toBe(false);
      expect(validarDadosFiscais({ regimeTributario: '', cnpj: '11222333000181' }).valido).toBe(false);
      expect(validarDadosFiscais({ regimeTributario: '', cnpj: '' }).valido).toBe(true);
    });
  });

  describe('PUT /api/auth/me com dados fiscais', () => {
    test('atualiza com dados fiscais válidos (200) e normaliza CNPJ sem máscara', async () => {
      mockUpdateSelect.mockResolvedValue({
        _id: PRESTADOR_ID,
        nome: 'Maria Silva',
        cnpj: '11222333000181',
        regimeTributario: 'MEI',
      });

      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenPrestador}`)
        .send({
          regimeTributario: 'MEI',
          cnpj: '11.222.333/0001-81',
        });

      expect(res.status).toBe(200);
      expect(res.body.user.cnpj).toBe('11222333000181');
      expect(res.body.user.regimeTributario).toBe('MEI');
      expect(mockUserFindByIdAndUpdate).toHaveBeenCalledWith(
        PRESTADOR_ID,
        {
          $set: {
            cnpj: '11222333000181',
            regimeTributario: 'MEI',
          },
        },
        { new: true, runValidators: true }
      );
    });

    test('rejeita CNPJ inválido com status 400', async () => {
      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenPrestador}`)
        .send({
          regimeTributario: 'MEI',
          cnpj: '11.222.333/0001-99',
        });

      expect(res.status).toBe(400);
      expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    test('rejeita regime tributário inválido com status 400', async () => {
      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenPrestador}`)
        .send({
          regimeTributario: 'INVALIDO',
          cnpj: '11222333000181',
        });

      expect(res.status).toBe(400);
      expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    test('rejeita SEM_CNPJ com cnpj preenchido com status 400', async () => {
      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenPrestador}`)
        .send({
          regimeTributario: 'SEM_CNPJ',
          cnpj: '11222333000181',
        });

      expect(res.status).toBe(400);
      expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    test('rejeita requisição sem token com status 401', async () => {
      const res = await request(app)
        .put('/api/auth/me')
        .send({
          regimeTributario: 'MEI',
          cnpj: '11222333000181',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('LGPD / RNF-01 — Proteção em rotas públicas de prestadores', () => {
    test('GET /api/prestadores seleciona apenas campos públicos e não expõe cnpj nem regimeTributario', async () => {
      mockUserCountDocuments.mockResolvedValue(1);
      mockLean.mockResolvedValue([
        {
          _id: PRESTADOR_ID,
          nome: 'Maria Silva',
          nomeComercial: 'Maria Elétrica',
          telefone: '93991234567',
          profissao: 'Eletricista',
          bio: 'Serviços residenciais',
          categoria: 'Obras, Reformas e Manutenção Residencial',
          bairro: 'Centro',
          cidade: 'Óbidos',
          estado: 'PA',
          mediaAvaliacoes: null,
        },
      ]);

      const res = await request(app).get('/api/prestadores');

      expect(res.status).toBe(200);
      expect(mockListSelect).toHaveBeenCalledTimes(1);
      const camposSelecionados = mockListSelect.mock.calls[0][0];
      expect(camposSelecionados).not.toContain('cnpj');
      expect(camposSelecionados).not.toContain('regimeTributario');
      expect(res.body[0]).not.toHaveProperty('cnpj');
      expect(res.body[0]).not.toHaveProperty('regimeTributario');
    });

    test('GET /api/prestadores/:id seleciona apenas campos públicos e não expõe cnpj nem regimeTributario', async () => {
      mockFindOneSelect.mockResolvedValue({
        _id: PRESTADOR_ID,
        nome: 'Maria Silva',
        nomeComercial: 'Maria Elétrica',
        telefone: '93991234567',
        profissao: 'Eletricista',
        bio: 'Serviços residenciais',
        categoria: 'Obras, Reformas e Manutenção Residencial',
        bairro: 'Centro',
        cidade: 'Óbidos',
        estado: 'PA',
        mediaAvaliacoes: null,
      });

      const res = await request(app).get(`/api/prestadores/${PRESTADOR_ID}`);

      expect(res.status).toBe(200);
      expect(mockFindOneSelect).toHaveBeenCalledTimes(1);
      const camposSelecionados = mockFindOneSelect.mock.calls[0][0];
      expect(camposSelecionados).not.toContain('cnpj');
      expect(camposSelecionados).not.toContain('regimeTributario');
      expect(res.body).not.toHaveProperty('cnpj');
      expect(res.body).not.toHaveProperty('regimeTributario');
    });
  });
});
