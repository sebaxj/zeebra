// import packages
import { Router } from 'express';
import * as indexController from '../controllers/index.controller';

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

// export to make importable by 'app.ts'
export default router;
