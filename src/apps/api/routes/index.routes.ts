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
// GET '/f/[options]'
//--------
router.get('/f/', indexController.filters);

// export to make importable by 'app.ts'
module.exports = router;
