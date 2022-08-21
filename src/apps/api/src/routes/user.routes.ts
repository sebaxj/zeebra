// import packages
import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { userAuthenticator } from '../middleware/user.auth';

// routes
const router = Router();

//--------
// POST '/register'
//--------
router.post('/register', userController.createUser);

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
// PUT '/:username'
//--------
router.put('/:username', [userAuthenticator], userController.updateUser);

//--------
// PUT '/password/:username'
//--------
router.put('/password/:username', [userAuthenticator], userController.updatePassword);

//--------
// PUT '/password-reset'
//--------
router.put('/password-reset/reset', userController.userResetPassword);

//--------
// PUT '/password-reset/request'
//--------
router.put('/password-reset/request', userController.requestPasswordReset);

//--------
// POST '/follow/:username'
//--------
router.put('/follow/:username', [userAuthenticator], userController.followUser);

//--------
// POST '/unfollow/:username'
//--------
router.put('/unfollow/:username', [userAuthenticator], userController.unfollowUser);

//--------
// POST '/block/:username'
//--------
router.put('/block/:username', [userAuthenticator], userController.blockUser);

//--------
// POST '/unblock/:username'
//--------
router.put('/unblock/:username', [userAuthenticator], userController.unblockUser);

//--------
// GET '/:username'
//--------
router.get('/:username', [userAuthenticator], userController.getUser);

//--------
// DELETE '/:username'
//--------
router.delete('/:username', [userAuthenticator], userController.deleteUser);

// export to make importable by 'app.ts'
export default router;
