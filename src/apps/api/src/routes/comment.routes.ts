// import packages
import { Router } from 'express';
import * as commentController from '../controllers/comment.controller';
import { userAuthenticator } from '../middleware/user.auth';

// routes
const router = Router();

//--------
// POST '/create'
//--------
router.post('/create', [userAuthenticator], commentController.createComment);

//--------
// PUT '/:id'
//--------
router.put('/:id', [userAuthenticator], commentController.updateComment);

//--------
// POST '/:id/like'
//--------
router.post('/:id/like', [userAuthenticator], commentController.likeComment);

//--------
// DELETE '/:id/unlike'
//--------
router.delete('/:id/unlike', [userAuthenticator], commentController.unlikeComment);

//--------
// POST '/:id/report'
//--------
router.post('/:id/report', [userAuthenticator], commentController.reportComment);

//--------
// DELETE '/:id'
//--------
router.delete('/:id', [userAuthenticator], commentController.deleteComment);

//--------
// POST '/:id/comment-reply'
//--------
router.post('/:id/comment-reply', [userAuthenticator], commentController.createCommentReply);

//--------
// PUT '/comment-reply/:id'
//--------
router.put('/comment-reply/:id', [userAuthenticator], commentController.updateCommentReply);

//--------
// POST '/comment-reply/:id/like'
//--------
router.post('/comment-reply/:id/like', [userAuthenticator], commentController.likeCommentReply);

//--------
// DELETE '/comment-reply/:id/unlike'
//--------
router.delete(
  '/comment-reply/:id/unlike',
  [userAuthenticator],
  commentController.unlikeCommentReply,
);

//--------
// POST '/comment-reply/:id/report'
//--------
router.post('/comment-reply/:id/report', [userAuthenticator], commentController.reportCommentReply);

//--------
// DELETE '/comment-reply/:id'
//--------
router.delete('/comment-reply/:id', [userAuthenticator], commentController.deleteCommentReply);

// export router to be imported in app.ts
export default router;
