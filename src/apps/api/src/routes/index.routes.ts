// import packages
import { Router } from 'express';
import * as indexController from '../controllers/index.controller';
import { userAuthenticator } from '../middleware/user.auth';
import ESAPI from 'escape-html';

// routes
const router = Router();

//--------
// Temp route to return a healthy response
//--------
router.get('/', (req: any, res: any) => {
  return res.status(200).send(ESAPI('Healthy'));
});

//--------
// GET '/?filter=filter&location=location&scope=scope'
//--------
router.get('/tmp', [userAuthenticator], indexController.getFeed);

// export to make importable by 'app.ts'
export default router;
