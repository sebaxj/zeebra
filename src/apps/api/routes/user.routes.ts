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
router.post('/', userController.postUser);

//--------
// PUT '/:username'
//--------
router.put('/:username', userController.putUser);

//--------
// POST '/follow/:username'
//--------
router.post('/follow/:username', userController.followUser);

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
