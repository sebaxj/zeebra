// empty export statement to make this file a module
export {};

// import packages
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller.ts');
import { userAuthenticator } from '../middleware/user.auth';

// routes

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
// PUT '/:username'
//--------
router.put('/:username', [userAuthenticator], userController.updateUser);

//--------
// PUT '/password/:username'
//--------
router.put('/password/:username', [userAuthenticator], userController.updatePassword);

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
module.exports = router;
