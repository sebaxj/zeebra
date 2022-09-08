// import packages
import { Router } from 'express';
import * as indexController from '../controllers/index.controller';
import { userAuthenticator } from '../middleware/user.auth';

// routes
const router = Router();

//--------
// GET '/?filter=filter&location=location&scope=scope'
//--------
router.get('/', [userAuthenticator], indexController.getFeed);

// export to make importable by 'app.ts'
export default router;
