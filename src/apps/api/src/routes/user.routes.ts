// empty export statement to make this file a module
export {};

// import packages
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller.ts');

// routes

//--------
// POST '/'
//--------
router.post('/', userController.createUser);

//--------
// PUT '/:username'
//--------
router.put('/:username', userController.updateUser);

//--------
// PUT '/password/:username'
//--------
router.put('/password/:username', userController.updatePassword);

//--------
// POST '/follow/:username'
//--------
router.put('/follow/:username', userController.followUser);

//--------
// POST '/unfollow/:username'
//--------
router.put('/unfollow/:username', userController.unfollowUser);

//--------
// POST '/block/:username'
//--------
router.put('/block/:username', userController.blockUser);

//--------
// POST '/unblock/:username'
//--------
router.put('/unblock/:username', userController.unblockUser);

//--------
// GET '/:username'
//--------
router.get('/:username', userController.getUser);

//--------
// DELETE '/:username'
//--------
router.delete('/:username', userController.deleteUser);

// export to make importable by 'app.ts'
module.exports = router;
