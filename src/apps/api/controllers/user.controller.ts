/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
const User = require('../models/user.model.ts');
const { response } = require('express');

exports.endpoint = (req, res) => {
	res.status(200).json({ message: 'You are in the Users Endpoint.' });
};

//--------
// POST '/'
//--------
exports.postUser = async (req, res) => {
	// create new user object
	const newUser = new User({
		username: req.body.username,
	});

	// save new user document to User collection
	newUser
		.save()
		.then(() => {
			res.status(200).json({
				status: 'success',
				username: req.body.username,
				render: ['map', 'personal posts', 'friends posts', 'saved posts', 'recommended posts', 'location'],
			});
		})
		.catch((err) => {
			res.status(404).json({ FAIL: err });
			console.log(err);
		});
};

//--------
// PUT '/'
//--------
exports.putUser = (req, res) => {
	res.status(200).json({ message: "PUT '/'" });
};

//--------
// GET '/id#'
//--------
exports.getUser = (req, res) => {
	res.status(200).json({ message: "GET '/id#'" });
};

//--------
// DELETE '/id#'
//--------
exports.deleteUser = (req, res) => {
	res.status(200).json({ message: "DELETE '/id#'" });
};

//--------
// GET '/all'
//--------
exports.getAllUsers = (req, res) => {
	res.status(200).json({ message: "GET '/all'" });
};

//--------
// DELETE '/all' [DANGEROUS]
//--------
exports.deleteAllUsers = (req, res) => {
	// delete all user documents from User collection
	User.deleteMany({})
		.then(() => {
			res.status(200).json({ success: 'Deleted all Users' });
		})
		.catch((err) => {
			res.status(404).json({ FAIL: err });
		});
};
