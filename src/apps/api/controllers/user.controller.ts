// empty export statement to make this file a module
export {};

/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
const User = require('../models/user.model.ts');
// const { response } = require('express');

exports.base = (req: any, res: any) => {
    res.status(404).json({ message: 'No Page Found' });
};

//--------
// POST '/'
//--------
exports.postUser = async (req: any, res: any) => {
    // create new user object
    const newUser: any = new User({
        username: req.body.username,
    });

    // save new user document to User collection
    newUser
        .save()
        .then(() => {
            res.status(200).json({
                status: 'success',
                username: req.body.username,
            });
        })
        .catch((err: any) => {
            res.status(404).json({ FAIL: err });
            console.log(err);
        });
};

//--------
// PUT '/'
//--------
exports.putUser = (req: any, res: any) => {
    res.status(200).json({ message: "PUT '/'" });
};

//--------
// GET '/:username'
//--------
exports.getUser = (req: any, res: any) => {
    res.status(200).json({ message: "GET '/:username'" });
};

//--------
// DELETE '/:username'
//--------
exports.deleteUser = (req: any, res: any) => {
    res.status(200).json({ message: "DELETE '/:username'" });
};

//--------
// GET '/all'
//--------
exports.getAllUsers = (req: any, res: any) => {
    res.status(200).json({ message: "GET '/all'" });
};

//--------
// DELETE '/all' [DANGEROUS]
//--------
exports.deleteAllUsers = (req: any, res: any) => {
    // delete all user documents from User collection
    User.deleteMany({})
        .then(() => {
            res.status(200).json({ success: 'Deleted all Users' });
        })
        .catch((err: any) => {
            res.status(404).json({ FAIL: err });
        });
};
