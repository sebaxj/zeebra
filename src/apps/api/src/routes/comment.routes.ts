// import packages
import { Router } from 'express';
import * as commentController from '../controllers/comment.controller';
import { userAuthenticator } from '../middleware/user.auth';

// routes
const router = Router();

//--------
// POST '/comment/create'
//--------
router.post('/create', [userAuthenticator], commentController.createComment);

//--------
// PUT '/:id/comment'
//--------
router.put('/:id/comment', [userAuthenticator], commentController.updateComment);

//--------
// POST '/:id/comment/like'
//--------
router.post('/:id/comment/like', [userAuthenticator], commentController.likeComment);

//--------
// DELETE '/:id/comment/unlike'
//--------
router.delete('/:id/comment/unlike', [userAuthenticator], commentController.unlikeComment);

//--------
// POST '/:id/comment/report'
//--------
router.post('/:id/comment/report', [userAuthenticator], commentController.reportComment);

//--------
// DELETE '/:id/comment'
//--------
router.delete('/:id/comment', [userAuthenticator], commentController.deleteComment);

//--------
// POST '/:id/comment-reply'
//--------
router.post('/:id/comment-reply', [userAuthenticator], commentController.createCommentReply);

//--------
// PUT '/:id/comment-reply'
//--------
router.put('/:id/comment-reply', [userAuthenticator], commentController.updateCommentReply);

//--------
// POST '/:id/comment/like'
//--------
router.post('/:id/comment-reply/like', [userAuthenticator], commentController.likeCommentReply);

//--------
// DELETE '/:id/comment/unlike'
//--------
router.delete('/:id/comment-reply/unlike', [userAuthenticator], commentController.unlikeCommentReply);

//--------
// POST '/:id/comment-reply/report'
//--------
router.post('/:id/comment-reply/report', [userAuthenticator], commentController.reportCommentReply);

//--------
// DELETE '/:id/comment-reply'
//--------
router.delete('/:id/comment-reply', [userAuthenticator], commentController.deleteCommentReply);

// export router to be imported in app.ts
export default router;
