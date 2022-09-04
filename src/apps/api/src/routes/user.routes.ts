// import packages
import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { userAuthenticator, userSelfAuthenticator } from '../middleware/user.auth';
import { uploadMedia, sharpifyAndUpload } from '../middleware/multerS3.middleware';
import { AWS_PROFILE_PICTURE_BUCKET } from '../utils/constants';

// routes
const router = Router();

//--------
// POST '/register'
//--------
router.post(
  '/register',
  [uploadMedia('profilePicture'), sharpifyAndUpload(AWS_PROFILE_PICTURE_BUCKET)],
  userController.createUser,
);

//--------
// PUT '/confirm-new'
//--------
router.put('/confirm-new', [userAuthenticator], userController.confirmNewUser);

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
  [userSelfAuthenticator, uploadMedia('profilePicture'), sharpifyAndUpload(AWS_PROFILE_PICTURE_BUCKET)],
  userController.updateProfilePicture,
);

//--------
// PUT '/:username'
//--------
router.put('/:username', [userAuthenticator], userController.updateUser);

//--------
// PUT '/password/:username'
//--------
router.put('/:username/password', [userAuthenticator], userController.updatePassword);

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
router.post('/:username/follow', [userAuthenticator], userController.followUser);

//--------
// PUT '/:username/unfollow'
//--------
router.put('/:username/unfollow', [userAuthenticator], userController.unfollowUser);

//--------
// POST '/block/:username'
//--------
router.put('/:username/block', [userAuthenticator], userController.blockUser);

//--------
// PUT '/unblock/:username'
//--------
router.put('/:username/unblock', [userAuthenticator], userController.unblockUser);

//--------
// GET '/:username'
//--------
router.get('/:username', [userAuthenticator], userController.getUser);

//--------
// POST '/:username/report'
//--------
router.post('/:username/report', [userAuthenticator], userController.reportUser);

//--------
// DELETE '/:username'
//--------
router.delete('/:username/delete', [userAuthenticator], userController.deleteUser);

// export to make importable by 'app.ts'
export default router;
