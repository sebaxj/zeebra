// import packages
import { Router } from 'express';
import * as postsController from '../controllers/posts.controller';
import { userAuthenticator } from '../middleware/user.auth';
import { uploadMedia, sharpifyAndUpload } from '../middleware/multerS3.middleware';

// routes
const router = Router();

/**
 *
 * @swagger
 * /p/create:
 *  post:
 *     summary: Create a new post.
 *     description: Create a new post.
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            $ref: '#/components/schemas/CreatePostRequestDto'
 *     responses:
 *      201:
 *        description: Post created successfully.
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/PostResponseDto'
 *      400:
 *        description: Error uploading the media to S3.
 *      500:
 *        description: Internal server error.
 */
router.post(
  '/create',
  [userAuthenticator, uploadMedia('media'), sharpifyAndUpload('posts/')],
  postsController.createPost,
);

//--------
// PUT '/p/:id'
//--------
router.put('/:id', [userAuthenticator], postsController.updatePost);

//--------
// GET '/p/search?user=user&filter=filter&longitude=longitude&latitude=latitude'
//--------
router.get('/search?', [userAuthenticator], postsController.searchPosts);

//--------
// GET '/p/liked?filter=filter&location=location'
//--------
router.get('/liked', [userAuthenticator], postsController.getLikedPosts);

//--------
// GET '/p/saved?filter=filter&location=location'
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
// POST '/p/:id/report'
//--------
router.post('/:id/report', [userAuthenticator], postsController.reportPost);

//--------
// DELETE '/p/:id/delete'
//--------
router.delete('/:id/delete', [userAuthenticator], postsController.deletePost);

// export to make importable by 'app.ts'
export default router;
