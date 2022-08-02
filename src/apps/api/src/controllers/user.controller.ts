/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { UserInterface, User } from '../models/user.model';
import { ResponseDto } from '../interfaces/responseDto.interface';
import { HydratedDocument } from 'mongoose';

//--------
// POST '/'
//--------
exports.postUser = async (req: any, res: any) => {
    // create new user object
    const newUser: HydratedDocument<UserInterface> = new User({
        username: req.body.username,
        password: req.body.password,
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
    const result = await User.insertOne(newUser)
        .then(() => {
            let responseDto: ResponseDto = {
                data: newUser.toJSON(),
                error: null,
                meta: null,
            };
            res.status(200).json(responseDto);
        })
        .catch((err: any) => {
            let responseDto: ResponseDto = {
                data: null,
                error: err,
                meta: null,
            };
            // TODO: what is corrrect error code?
            res.status(500).json(responseDto);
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
            let responseDto: ResponseDto = {
                data: res.body,
                error: null,
                meta: null,
            };
            res.status(200).json(responseDto);
        })
        .catch((err: any) => {
            let responseDto: ResponseDto = {
                data: null,
                error: err,
                meta: null,
            };
            res.status(500).json(responseDto);
        });
};
