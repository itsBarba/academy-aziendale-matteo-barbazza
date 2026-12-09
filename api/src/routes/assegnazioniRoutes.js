import { Router } from 'express';
import * as assegnazioniController from '../controllers/assegnazioniController.js';
import { autentica, soloDipendenti, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

router.use(autentica);

router.get('/', assegnazioniController.elenco);
router.post('/', soloReferenti, assegnazioniController.crea);
router.get('/:id', assegnazioniController.dettaglio);
router.put('/:id', soloReferenti, assegnazioniController.modifica);
router.delete('/:id', soloReferenti, assegnazioniController.elimina);
router.put('/:id/completa', soloDipendenti, assegnazioniController.completa);
router.put('/:id/annulla', soloReferenti, assegnazioniController.annulla);

export default router;
