import express from 'express';
import {
  listarPrestadores,
  getPrestadorPorId,
  avaliarPrestador,
} from '../controllers/prestadorController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', listarPrestadores); // pública, sem autenticação
router.get('/:id', getPrestadorPorId); // pública, sem autenticação
router.post('/:id/avaliar', requireAuth, avaliarPrestador); // autenticada

export default router;