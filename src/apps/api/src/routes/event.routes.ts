// import packages
import { Router } from 'express';
import { userAuthenticator } from '../middleware/user.auth';
import * as eventController from '../controllers/event.controller';

// routes
const router = Router();

//--------
// POST '/invite'
//--------
router.post('/invite', [userAuthenticator], eventController.createEvent);

//--------
// GET '/:id'
//--------
router.get('/:id', [userAuthenticator], eventController.getEvent);

// export to make importable by 'app.ts'
export default router;
