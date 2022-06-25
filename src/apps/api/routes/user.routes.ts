// empty export statement to make this file a module
export {};

// import packages
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller.ts');

// routes

//--------
// GET '/'
//--------
router.get('/', userController.base);

//--------
// POST '/'
//--------
router.post('/', userController.postUser);

//--------
// PUT '/:username'
//--------
router.put('/:username/', userController.putUser);

//--------
// GET '/:username'
//--------
router.get('/:username', userController.getUser);

//--------
// DELETE '/:username'
//--------
router.delete('/:username', userController.deleteUser);

//--------
// GET '/all'
//--------
router.get('/all', userController.getAllUsers);

//--------
// DELETE '/all' [DANGEROUS]
//--------
router.delete('/all', userController.deleteAllUsers);

// export to make importable by 'app.ts'
module.exports = router;
