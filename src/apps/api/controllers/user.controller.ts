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

// FIX: response data object
/**
 * ResponseDto interface
 */
interface ResponseDto {
    /**
     * Data returned in the response DTO.
     * Contains the body  of the request if  successful, null otherwise.
     */
    data: any;
    /**
     * Error report returned in the response DTO.
     * Contains the error code and summary, null otherwise.
     */
    error: any;
    /**
     * Meta data returned in the response DTO.
     * Contains meta data relevant to the returned response, null otherwise.
     */
    meta: any;
}

//--------
// POST '/'
//--------
exports.postUser = async (req: any, res: any) => {
    // create new user object
    // TODO: type of user schema?
    const newUser: any = new User({
        username: req.body.username,
        passwoed: req.body.password,
        email: req.body.email,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        location: req.body.location,
        following: [], // TODO: initialize these?
        followers: [],
        likedPosts: [],
        savedPosts: [],
    });

    // save new user document to User collection
    newUser
        .save()
        .then(() => {
            res.status(200).json({
                // TODO: create standard response object
                data: req.body,
                error: null,
                meta: null,
            });
        })
        .catch((err: any) => {
            // TODO: what is corrrect error code?
            res.status(500).json({
                data: null,
                error: err,
                meta: null,
            });
            // FIX: switch to logging instead of console
            console.log(err);
        });
};

//--------
// PUT '/'
//--------
exports.putUser = (req: any, res: any) => {
    User.updateOne(
        {
            item: req.body.username,
        },
        { $set: {}, $currentDate: { lastModified: true } }, // TODO: add $set fields
    ).then(() => {
        let responseDto: ResponseDto = {
            data: res.body,
            error: null,
            meta: null,
        };
        res.status(200)
            .json(responseDto)
            .catch((err: any) => {
                let responseDto: ResponseDto = {
                    data: null,
                    error: err,
                    meta: null,
                };
                res.status(500).json(responseDto);
            });
    });
};

// TODO: implement
//--------
// GET '/:username'
//--------
exports.getUser = (req: any, res: any) => {
    res.status(200).json({ message: "GET '/:username'" });
};

// TODO: implement
//--------
// POST '/follow/:username'
//--------
exports.followUser = (req: any, res: any) => {
    res.status(200).json({ message: "POST '/follow/:username'" });
};

//--------
// DELETE '/:username'
//--------
exports.deleteUser = (req: any, res: any) => {
    User.deleteOne({ username: req.params.username })
        .then(() => {
            res.status(200).json({
                data: res.body,
                error: null,
                meta: null,
            });
        })
        .catch((err: any) => {
            res.status(500).json({
                data: null,
                error: err,
                meta: null,
            });
        });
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
