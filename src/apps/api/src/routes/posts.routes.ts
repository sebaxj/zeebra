// import packages
import { Router } from 'express';
import * as postsController from '../controllers/posts.controller';

// routes
const router = Router();

//--------
// GET '/p/'
//--------
router.get('/', postsController.base);

// export to make importable by 'app.ts'
export default router;
