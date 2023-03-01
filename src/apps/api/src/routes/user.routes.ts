/**
 * @swagger
 * components:
 *   schemas:
 *     CreateUserRequestDto:
 *       type: object
 *       required:
 *         - username
 *         - password
 *         - firstName
 *         - lastName
 *         - phoneCountryCode
 *         - phoneNumber
 *       properties:
 *         username:
 *           type: string
 *           description: Username of the user
 *         firstName:
 *           type: string
 *           description: First name of the user
 *         lastName:
 *           type: string
 *           description: Last name of the user
 *         phoneCountryCode:
 *           type: string
 *           description: The phone country code of the user
 *         phoneNumber:
 *           type: string
 *           description: The phone number of the user
 *       example:
 *         username: johndoe
 *         firstName: John
 *         lastName: Doe
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 *
 *     UserFullDto:
 *       type: object
 *       required:
 *         - username
 *         - password
 *         - firstName
 *         - lastName
 *         - phoneCountryCode
 *         - phoneNumber
 *       properties:
 *         _id:
 *           type: string
 *           description: The MongoDB ID of the user
 *         username:
 *           type: string
 *           description: Username of the user
 *         firstName:
 *           type: string
 *           description: First name of the user
 *         lastName:
 *           type: string
 *           description: Last name of the user
 *         profilePicture:
 *           type: string
 *           description: The S3 key of the profile picture
 *         onesignalId:
 *           type: string
 *           description: The OneSignal Player ID of the user
 *         phoneCountryCode:
 *           type: string
 *           description: The phone country code of the user
 *         phoneNumber:
 *           type: string
 *           description: The phone number of the user
 *         email:
 *           type: string
 *           description: The email of the user
 *         googleAuth:
 *           type: boolean
 *           description: Whether the user used Google to sign up
 *         private:
 *           type: boolean
 *           description: Whether the user is private
 *         verified:
 *           type: boolean
 *           description: Whether the user is verified
 *       example:
 *         _id: 63e053919952420d0bfb7571
 *         username: johndoe
 *         firstName: John
 *         lastName: Doe
 *         profilePicture: default
 *         onesignalId: 63e053919952420d0bfb7571
 *         phoneCountryCode: "+1"
 *         phoneNumber: "1234567890"
 *         email: undefined
 *         googleAuth: false
 *         private: false
 *         verified: false
 */
// import packages
import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { userAuthenticator, userSelfAuthenticator } from '../middleware/user.auth';
import { uploadMedia, sharpifyAndUpload } from '../middleware/multerS3.middleware';

// routes
const router = Router();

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
 *            $ref: '#/components/schemas/CreateUserRequestDto'
 *     responses:
 *      201:
 *        description: New user created.
 *        content:
 *          application/json:
 *            schema:
 *              $ref: '#/components/schemas/UserFullDto'
 *      500:
 *        description: Internal server error.
 */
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
// GET '/:username/search?q=:query'
//--------
router.get('/search?', [userAuthenticator], userController.searchUser);

//--------
// GET '/:id'
//--------
router.get('/:id', [userAuthenticator], userController.getUser);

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
