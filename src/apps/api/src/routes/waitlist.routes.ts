// import packages
import { Router } from 'express';
import * as waitlistController from '../controllers/waitlist.controller';

// routes
const router = Router();

//--------
// POST '/waitlist'
//--------
router.post('/', waitlistController.createWaitlistUser);

// export to make importable by 'app.ts'
export default router;
