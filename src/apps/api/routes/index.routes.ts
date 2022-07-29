// empty export statement to make this file a module
export {};

// import packages
const express = require('express');
const router = express.Router();
const indexController = require('../controllers/index.controller.ts');

// routes

//--------
// GET '/'
//--------
router.get('/', indexController.base);

//--------
// GET '/filter/[QUERY_STRING]'
//--------
router.get('/filter/', indexController.filters);

// export to make importable by 'app.ts'
module.exports = router;
