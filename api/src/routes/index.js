import { Router } from 'express';
import utentiRoutes from './utentiRoutes.js';
import categorieRoutes from './categorieRoutes.js';
import corsiRoutes from './corsiRoutes.js';
import assegnazioniRoutes from './assegnazioniRoutes.js';
import statisticheRoutes from './statisticheRoutes.js';

const router = Router();

router.get('/salute', (req, res) => {
  res.json({ stato: 'ok' });
});

router.use('/utenti', utentiRoutes);
router.use('/categorie', categorieRoutes);
router.use('/corsi', corsiRoutes);
router.use('/assegnazioni-corsi', assegnazioniRoutes);
router.use('/statistiche', statisticheRoutes);

export default router;
