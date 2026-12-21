import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { validarFotoPerfil } from '../src/utils/validarFotoPerfil.js';

const TEST_SECRET = 'segredo_teste_foto_perfil_2026';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = TEST_SECRET;

const USER_ID = '64b079bc54fe7ee8a8a2da01';
const IMAGEM_JPEG_VALIDA = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==';
const IMAGEM_SVG_XSS = 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj48L3N2Zz4=';

const usuarioMock = {
  _id: USER_ID,
  nome: 'Carlos Silva',
  email: 'carlos@obidos.com',
  ativo: true,
  tipo: 'prestador',
};

const mockUserFindById = jest.fn(() => ({
  select: jest.fn().mockResolvedValue(usuarioMock),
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

class MockUser {}
MockUser.findById = mockUserFindById;
MockUser.findByIdAndUpdate = mockUserFindByIdAndUpdate;
MockUser.countDocuments = mockUserCountDocuments;
MockUser.find = mockUserFind;

await jest.unstable_mockModule('../src/models/User.js', () => ({ default: MockUser }));

const { default: app } = await import('../src/server.js');
const tokenUsuario = jwt.sign({ id: USER_ID }, TEST_SECRET, { expiresIn: '8h' });

describe('Foto de Perfil — Validação, PUT /api/auth/me e Vitrine', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validarFotoPerfil', () => {
    test('aceita string vazia e Data URLs JPEG, PNG e WebP válidas', () => {
      expect(validarFotoPerfil('').valido).toBe(true);
      expect(validarFotoPerfil(IMAGEM_JPEG_VALIDA).valido).toBe(true);
      expect(validarFotoPerfil('data:image/png;base64,iVBORw0KGgo=').valido).toBe(true);
      expect(validarFotoPerfil('data:image/webp;base64,UklGRh4=').valido).toBe(true);
    });

    test('rejeita SVG, URLs externas e strings arbitrárias', () => {
      expect(validarFotoPerfil(IMAGEM_SVG_XSS).valido).toBe(false);
      expect(validarFotoPerfil('https://exemplo.com/foto.jpg').valido).toBe(false);
      expect(validarFotoPerfil('javascript:alert(1)').valido).toBe(false);
    });

    test('rejeita imagem acima do limite de caracteres', () => {
      const grande = `data:image/jpeg;base64,${'A'.repeat(200 * 1024)}`;
      expect(validarFotoPerfil(grande).valido).toBe(false);
    });
  });

  describe('PUT /api/auth/me com fotoPerfil', () => {
    test('atualiza fotoPerfil válida com status 200', async () => {
      mockUpdateSelect.mockResolvedValue({
        ...usuarioMock,
        fotoPerfil: IMAGEM_JPEG_VALIDA,
      });

      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({ fotoPerfil: IMAGEM_JPEG_VALIDA });

      expect(res.status).toBe(200);
      expect(res.body.user.fotoPerfil).toBe(IMAGEM_JPEG_VALIDA);
      expect(mockUserFindByIdAndUpdate).toHaveBeenCalledWith(
        USER_ID,
        { $set: { fotoPerfil: IMAGEM_JPEG_VALIDA } },
        { new: true, runValidators: true }
      );
    });

    test('permite remover a foto enviando string vazia (200)', async () => {
      mockUpdateSelect.mockResolvedValue({
        ...usuarioMock,
        fotoPerfil: '',
      });

      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({ fotoPerfil: '' });

      expect(res.status).toBe(200);
      expect(res.body.user.fotoPerfil).toBe('');
    });

    test('rejeita SVG ou formato inválido com status 400', async () => {
      const res = await request(app)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${tokenUsuario}`)
        .send({ fotoPerfil: IMAGEM_SVG_XSS });

      expect(res.status).toBe(400);
      expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    });

    test('rejeita requisição sem token com status 401', async () => {
      const res = await request(app)
        .put('/api/auth/me')
        .send({ fotoPerfil: IMAGEM_JPEG_VALIDA });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/prestadores com fotoPerfil', () => {
    test('inclui fotoPerfil nos campos públicos da vitrine', async () => {
      mockUserCountDocuments.mockResolvedValue(1);
      mockLean.mockResolvedValue([
        {
          _id: USER_ID,
          nome: 'Carlos Silva',
          fotoPerfil: IMAGEM_JPEG_VALIDA,
        },
      ]);

      const res = await request(app).get('/api/prestadores');

      expect(res.status).toBe(200);
      expect(mockListSelect.mock.calls[0][0]).toContain('fotoPerfil');
      expect(res.body[0].fotoPerfil).toBe(IMAGEM_JPEG_VALIDA);
    });
  });
});
