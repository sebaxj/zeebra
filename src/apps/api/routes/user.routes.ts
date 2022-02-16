// import packages
const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller.ts');

// routes

//--------
// GET '/'
//--------
router.get('/', userController.endpoint);

//--------
// POST '/'
//--------
router.post('/', userController.postUser);

//--------
// PUT '/'
//--------
router.put('/', userController.putUser);

//--------
// GET '/id#'
//--------
router.get('/id', userController.getUser);

//--------
// DELETE '/id#'
//--------
router.delete('/id', userController.deleteUser);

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
