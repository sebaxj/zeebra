// empty export statement to make this file a module
export {};

// import packages
const express = require('express');
const router = express.Router();
const postsController = require('../controllers/posts.controller.ts');

// routes

//--------
// GET '/p/'
//--------
router.get('/', postsController.base);

// export to make importable by 'app.ts'
module.exports = router;
