// import packages
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

// Express instance: 'app'
const app = express();

// import routes
const indexRoutes = require('./routes/index.routes.ts');
const userRoutes = require('./routes/user.routes.ts');

// connect server to database
mongoose
	.connect(process.env.MONGO_CONN_URL, {
		useNewUrlParser: true,
		useUnifiedTopology: true,
	})
	.then(() => {
		// check for successful connection to db
		console.log('Database connected:', process.env.MONGO_CONN_URL);
	})
	.catch((err) => {
		console.log('Cannot connect to the database!', err);
		process.exit();
	});

// send fetch requests to the router
app.use('/', indexRoutes);
app.use('/users', userRoutes);

// make exportable so that it can be seen by other files
module.exports = app;
