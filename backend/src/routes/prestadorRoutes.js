import express from 'express';
import { getPrestadorPorId } from '../controllers/prestadorController.js';

const router = express.Router();

router.get('/:id', getPrestadorPorId); // pública, sem autenticação

export default router;