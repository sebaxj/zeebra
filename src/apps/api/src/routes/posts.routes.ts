// import packages
import { Router } from 'express';
import * as postsController from '../controllers/posts.controller';
import { userAuthenticator } from '../middleware/user.auth';
import Uploader from '../middleware/multerS3.middleware';

// routes
const router = Router();

//--------
// POST '/p/create'
//--------
router.post(
  '/create',
  [userAuthenticator, Uploader('public-read', 'the-map-project-posts').single('profilePicture')],
  postsController.createPost,
);

//--------
// PUT '/p/:id'
//--------
router.put('/:id', [userAuthenticator], postsController.updatePost);

//--------
// GET '/p/all?user=userId&filter=filter'
//--------
router.get('/all?', [userAuthenticator], postsController.getAllPosts);

//--------
// GET '/p/liked?filter=filter1+filter2...'
//--------
router.get('/liked', [userAuthenticator], postsController.getLikedPosts);

//--------
// GET '/p/saved?filter=filter1+filter2...'
//--------
router.get('/saved', [userAuthenticator], postsController.getSavedPosts);

//--------
// GET '/p/:id'
//--------
router.get('/:id', [userAuthenticator], postsController.getPost);

//--------
// POST '/p/:id/like'
//--------
router.post('/:id/like', [userAuthenticator], postsController.likePost);

//--------
// DELETE '/p/:id/unlike'
//--------
router.delete('/:id/unlike', [userAuthenticator], postsController.unlikePost);

//--------
// POST '/p/:id/save'
//--------
router.post('/:id/save', [userAuthenticator], postsController.savePost);

//--------
// DELETE '/p/:id/unsave'
//--------
router.delete('/:id/unsave', [userAuthenticator], postsController.unsavePost);

//--------
// POST '/:id/comment'
//--------
router.post('/:id/comment', [userAuthenticator], postsController.commentPost);

//--------
// PUT '/:id/comment'
//--------
router.put('/:id/comment', [userAuthenticator], postsController.updateComment);

//--------
// DELETE '/:id/comment'
//--------
router.delete('/:id/comment', [userAuthenticator], postsController.deleteComment);

//--------
// POST '/p/:id/report'
//--------
router.post('/:id/report', [userAuthenticator], postsController.reportPost);

//--------
// DELETE '/p/:id/delete'
//--------
router.delete('/:id/delete', [userAuthenticator], postsController.deletePost);

// export to make importable by 'app.ts'
export default router;
