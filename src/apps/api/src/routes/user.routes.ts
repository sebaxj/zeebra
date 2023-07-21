// import packages
import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { userAuthenticator, userSelfAuthenticator } from '../middleware/user.auth';
import { uploadMedia, sharpifyAndUpload } from '../middleware/multerS3.middleware';

const router = Router();

/**
 *
 * @swagger
 * /user/phone-code:
 *  post:
 *     summary: Generate a confirmation code for a phone number.
 *     description: Generate a confirmation code for a unique phone number.
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            $ref: '#/components/schemas/PhoneVerificationRequestDto'
 *     responses:
 *      200:
 *        description: Phone number isn't already in-use.
 *      400:
 *        description: Phone number already in-use.
 *      500:
 *        description: Internal server error.
 */
router.post('/phone-code', userController.verifyPhoneNumber);

/**
 *
 * @swagger
 * /user/register:
 *  post:
 *     summary: Create a new user.
 *     description: Register a new user
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            $ref: '#/components/schemas/CreateNewUserDto'
 *     responses:
 *      201:
 *        description: New user created.
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/UserResponseFullDto'
 *      500:
 *        description: Internal server error.
 */
router.post('/register', userController.createUser);

/**
 *
 * @swagger
 * /user/phone-verify:
 *  post:
 *     summary: Verify a valid phone number.
 *     description: Verify a confirmation code for a valid phone number.
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            $ref: '#/components/schemas/PhoneCodeVerificationRequestDto'
 *     responses:
 *      200:
 *        description: Phone verified successfully.
 *      400:
 *        description: Phone number and code couldn't be verified.
 *      500:
 *        description: Internal server error.
 */
router.post('/phone-verify?', userController.verifyPhoneCode);

/**
 *
 * @swagger
 * /user/login:
 *  post:
 *     summary: Login a user.
 *     description: Login with username and password authorization.
 *     requestBody:
 *      required: true
 *      content:
 *        application/json:
 *          schema:
 *            $ref: '#/components/schemas/LoginUserRequestDto'
 *     responses:
 *      200:
 *        description: User logged in successfully.
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/UserResponseFullDto'
 *      500:
 *        description: Internal server error.
 */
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
router.put('/:id', [userAuthenticator], userController.updateUser);

//--------
// PUT '/:id/password'
//--------
router.put('/:id/password', [userAuthenticator], userController.updatePassword);

//--------
// PUT '/password-reset'
//--------
router.put('/password-reset/reset', userController.userResetPassword);

//--------
// POST '/password-reset/request'
//--------
router.post('/password-reset/request', userController.requestPasswordReset);

//--------
// POST '/follow/:followUser'
//--------
router.post('/follow/:followUser', [userAuthenticator], userController.followUser);

//--------
// POST /:id/followers'
//--------
router.post('/:id/followers', [userAuthenticator], userController.searchFollowers);

//--------
// POST /:id/followers'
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
router.post('/follow/reject/:rejectUser', [userSelfAuthenticator], userController.rejectFollowUser);

//--------
// POST '/:username/unfollow/:unfollowUser'
//--------
router.post('/unfollow/:unfollowUser', [userAuthenticator], userController.unfollowUser);

//--------
// POST '/block/:username/:blockUser'
//--------
router.post('/:username/block/:blockUser', [userSelfAuthenticator], userController.blockUser);

//--------
// POST '/unblock/:username/:unblockUser'
//--------
router.post('/:username/unblock/:unblockUser', [userSelfAuthenticator], userController.unblockUser);

//--------
// GET '/search?q=:query'
//--------
router.get('/search?', [userAuthenticator], userController.searchUser);

//--------
// GET '/search/all'
//--------
router.get('/search/all', [userAuthenticator], userController.getAllUsers);

//--------
// GET '/:id'
//--------
router.get('/:id', [userAuthenticator], userController.getUser);

//--------
// POST '/:username/report/:reportUser'
//--------
router.post('/:username/report/:reportUser', [userSelfAuthenticator], userController.reportUser);

//--------
// DELETE '/:username'
//--------
router.delete('/:username/delete', [userSelfAuthenticator], userController.deleteUser);

// export to make importable by 'app.ts'
export default router;
