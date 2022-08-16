// import packages
import { Router } from 'express';
import * as indexController from '../controllers/index.controller';

// routes
const router = Router();

//--------
// GET '/'
//--------
router.get('/', indexController.base);

//--------
// GET '/filter/[QUERY_STRING]'
//--------
router.get('/filter/', indexController.filters);

// export to make importable by 'app.ts'
export default router;
