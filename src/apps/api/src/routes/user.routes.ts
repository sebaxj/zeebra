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
// POST '/verify?code=<code>'
//--------
router.post('/verify?', [userAuthenticator], userController.verifyUser);

//--------
// GET '/login'
//--------
router.post('/login', userController.loginUser);

//--------
// GET '/google-auth'
//--------
router.get('/google-auth', userController.googleAuth);

//--------
// GET '/google-auth-redirect'
//--------
router.get('/google-auth-redirect', userController.googleAuthRedirect);

//--------
// POST '/logout'
//--------
router.post('/logout', userController.logoutUser);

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
// POST '/:username/follow/:followUser'
//--------
router.post('/:username/follow/:followUser', [userSelfAuthenticator], userController.followUser);

//--------
// POST /:username/followers'
//--------
router.post('/:id/followers', [userAuthenticator], userController.searchFollowers);

//--------
// POST /:username/followers'
//--------
router.post('/:id/following', [userAuthenticator], userController.searchFollowing);

//--------
// POST '/:username/follow/accept/:acceptUser'
//--------
router.post(
  '/:username/follow/accept/:acceptUser',
  [userSelfAuthenticator],
  userController.acceptFollowUser,
);

//--------
// POST '/:username/follow/reject/:rejectUser'
//--------
router.post(
  '/:username/follow/reject/:rejectUser',
  [userSelfAuthenticator],
  userController.rejectFollowUser,
);

//--------
// POST '/:username/unfollow/:unfollowUser'
//--------
router.post(
  '/:username/unfollow/:unfollowUser',
  [userSelfAuthenticator],
  userController.unfollowUser,
);

//--------
// POST '/block/:username/:blockUser'
//--------
router.post('/:username/block/:blockUser', [userSelfAuthenticator], userController.blockUser);

//--------
// POST '/unblock/:username/:unblockUser'
//--------
router.post('/:username/unblock/:unblockUser', [userSelfAuthenticator], userController.unblockUser);

//--------
// GET '/:username/search?q=:query'
//--------
router.get('/search?', [userAuthenticator], userController.searchUser);

//--------
// GET '/:username'
//--------
router.get('/:username', [userAuthenticator], userController.getUser);

//--------
// POST '/:username/report/:reportUser'
//--------
router.post('/:username/report/:reportUser', [userSelfAuthenticator], userController.reportUser);

//--------
// POST '/:username/invite'
//--------
router.post('/:username/invite', [userSelfAuthenticator], userController.inviteUsers);

//--------
// DELETE '/:username'
//--------
router.delete('/:username/delete', [userSelfAuthenticator], userController.deleteUser);

// export to make importable by 'app.ts'
export default router;
