// import packages
import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { userAuthenticator, userSelfAuthenticator } from '../middleware/user.auth';
import { uploadMedia, sharpifyAndUpload } from '../middleware/multerS3.middleware';

// routes
const router = Router();

//--------
// POST '/register'
//--------
router.post('/register', userController.createUser);

//--------
// GET '/login'
//--------
router.get('/login', userController.loginUser);

//--------
// GET '/logout'
//--------
router.get('/logout', userController.logoutUser);

//--------
// PUT '/:username/profile-picture'
//--------
router.put(
  '/:username/profile-picture',
  [userSelfAuthenticator, uploadMedia('profilePicture'), sharpifyAndUpload('profile-pictures/')],
  userController.updateProfilePicture,
);

//--------
// PUT '/:username'
//--------
router.put('/:username', [userSelfAuthenticator], userController.updateUser);

//--------
// PUT '/password/:username'
//--------
router.put('/:username/password', [userSelfAuthenticator], userController.updatePassword);

//--------
// PUT '/password-reset'
//--------
router.put('/password-reset/reset', userController.userResetPassword);

//--------
// POST '/password-reset/request'
//--------
router.post('/password-reset/request', userController.requestPasswordReset);

//--------
// POST '/:username/follow'
//--------
router.post('/:username/follow', [userSelfAuthenticator], userController.followUser);

//--------
// POST '/:username/follow/accept'
//--------
router.post('/:username/follow/accept', [userSelfAuthenticator], userController.acceptFollowUser);

//--------
// POST '/:username/follow/reject'
//--------
router.post('/:username/follow/reject', [userSelfAuthenticator], userController.rejectFollowUser);

//--------
// PUT '/:username/unfollow'
//--------
router.put('/:username/unfollow', [userSelfAuthenticator], userController.unfollowUser);

//--------
// POST '/block/:username'
//--------
router.put('/:username/block', [userSelfAuthenticator], userController.blockUser);

//--------
// PUT '/unblock/:username'
//--------
router.put('/:username/unblock', [userSelfAuthenticator], userController.unblockUser);

//--------
// GET '/:username'
//--------
router.get('/:username', [userAuthenticator], userController.getUser);

//--------
// POST '/:username/report'
//--------
router.post('/:username/report', [userSelfAuthenticator], userController.reportUser);

//--------
// DELETE '/:username'
//--------
router.delete('/:username/delete', [userSelfAuthenticator], userController.deleteUser);

// export to make importable by 'app.ts'
export default router;
