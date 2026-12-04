import express from 'express';
import { listarPrestadores, getPrestadorPorId } from '../controllers/prestadorController.js';

const router = express.Router();

router.get('/', listarPrestadores); // pública, sem autenticação
router.get('/:id', getPrestadorPorId); // pública, sem autenticação

export default router;