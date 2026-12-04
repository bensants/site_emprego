import { Router } from 'express';
import {
  getAll,
  getById,
  create,
  update,
  remove,
} from '../controllers/oportunidadeController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', requireAuth, create);
router.put('/:id', requireAuth, update);
router.delete('/:id', requireAuth, remove);

export default router;
