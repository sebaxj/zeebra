// import packages
import { Router } from 'express';
import * as indexController from '../controllers/index.controller';
import { userAuthenticator } from '../middleware/user.auth';

// routes
const router = Router();

/**
 *
 * @swagger
 * /:
 *  get:
 *     summary: Healthcheck
 *     description: Get the health of the API.
 *     responses:
 *      200:
 *        description: API status is OK.
 *      500:
 *        description: Internal server error.
 */
router.get('/', indexController.healthCheck);

//--------
// GET '/feed?filter=filter&location=location&scope=scope'
//--------
router.get('/feed', [userAuthenticator], indexController.getFeed);

//--------
// GET '/feed/new?latitude=latitude&longitude=longitude'
//--------
router.get('/feed/new', [userAuthenticator], indexController.generateFeed);

//--------
// GET '/csrf-token'
//--------
router.get('/csrf-token', indexController.getCsrfToken);

// export to make importable by 'app.ts'
export default router;
