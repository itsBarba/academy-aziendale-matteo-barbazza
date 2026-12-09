import { Router } from 'express';
import * as corsiController from '../controllers/corsiController.js';
import { autentica, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

// tutto il catalogo è riservato ai referenti
router.use(autentica, soloReferenti);

router.get('/', corsiController.elenco);
router.post('/', corsiController.crea);
router.get('/:id', corsiController.dettaglio);
router.put('/:id', corsiController.modifica);
router.delete('/:id', corsiController.elimina);
router.put('/:id/attiva', corsiController.attiva);
router.put('/:id/disattiva', corsiController.disattiva);

export default router;
