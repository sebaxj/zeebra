/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { UserInterface, User } from '../models/user.model';
import { Request, Response } from 'express';
import { UNAUTHORIZED_ERROR, response } from '../interfaces/responseDto.interface';
import { HydratedDocument } from 'mongoose';
import { verifyPassword } from '../middleware/user.auth';

// FIX: instead of this boolean, implemenent an auth middleware module to check for a JWT
const token = true;
const isMe = true;
const isFollowing = true;

// TODO: types for mongoose err?
// TODO: add logging instead of console

// interface for Request bodies
export interface TypedRequestBody<T> extends Express.Request {
    body: T;
    params: T;
}

//--------
// POST '/'
//--------
exports.createUser = async (
    req: TypedRequestBody<{ username: string; password: string; email: string; firstName: string; lastName: string }>,
    res: Response,
) => {
    // create new user object
    const newUser: HydratedDocument<UserInterface> = new User({
        username: req.body.username,
        password: req.body.password,
        email: req.body.email,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
    });

    // save new user document to User collection
    newUser
        .save()
        .then((savedUser: any) => {
            // user saved successfully
            return res.status(200).json(response(savedUser, null, null));
        })
        .catch((err: any) => {
            // error saving the user
            // TODO: what is corrrect error code?
            return res.status(500).json(response(null, err, null));
        });
};

//--------
// PUT '/:username'
//--------
exports.updateUser = async (req: Request, res: Response) => {
    // check for token
    if (token) {
        // update user and return the result
        User.findOneAndUpdate(
            {
                username: req.params.username,
            },
            { $set: req.body, $currentDate: { lastModified: true } },
            { runValidators: true, new: true },
        )
            .then((savedUser: any) => {
                // user updated successfully
                return res.status(200).json(response(savedUser, null, null));
            })
            .catch((err: any) => {
                // error updating the user
                return res.status(500).json(response(null, err, null));
            });
    } else {
        // token invalid
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};

//--------
// PUT '/password/:username'
//--------
exports.updatePassword = async (
    req: TypedRequestBody<{ username: string; password: string; newPassword: string }>,
    res: Response,
) => {
    // check for token
    if (token) {
        // pull hashed password from the database and check that the two passwords are different
        User.findOne({ username: req.params.username }, 'password')
            .then((user: any) => {
                verifyPassword(req.body.password, user.password.toString())
                    .then((passwordValidated: boolean) => {
                        if (passwordValidated) {
                            if (req.body.password === req.body.newPassword) {
                                // new and old password can't match
                                // TODO: correct status?
                                return res
                                    .status(400)
                                    .json(response(null, "New password can't be the same as the old password.", null));
                            }
                            // update password
                            user.set('password', req.body.newPassword);
                            // save the updated password
                            user.save()
                                .then((savedUser: any) => {
                                    return res.status(200).json(response(savedUser, null, null));
                                })
                                .catch((err: any) => {
                                    // TODO: correct status?
                                    return res.status(500).json(response(null, err, null));
                                });
                        } else {
                            // password validation failed
                            // TODO: correct status?
                            return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
                        }
                    })
                    .catch((err: any) => {
                        // bcrypt returned an error
                        // TODO: correct status?
                        return res.status(404).json(response(null, err, null));
                    });
            })
            .catch((err: any) => {
                // error retrieving the user
                // TODO: correct status?
                return res.status(404).json(response(null, err, null));
            });
    } else {
        // token is invalid
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};

//--------
// GET '/:username'
//--------
exports.getUser = async (req: TypedRequestBody<{ username: string }>, res: Response) => {
    // check for token
    if (token) {
        if (isMe) {
            // return own profile
            const labelsToReturn =
                '_id username email firstName lastName location following followers likedPosts savedPosts';
            User.findOne({ username: req.params.username }, labelsToReturn)
                .then((user: any) => {
                    // user document retrieved successfully
                    return res.status(200).json(response(user, null, null));
                })
                .catch((err: any) => {
                    // error retrieving user document
                    return res.status(404).json(response(null, err, null));
                });
        } else {
            // return someone else's profile
            const labelsToReturn = '_id username firstName lastName location following followers likedPosts';
            User.findOne({ username: req.params.username }, labelsToReturn)
                .then((user: any) => {
                    // user document retrieved successfully
                    res.status(200).json(response(user, null, null));
                })
                .catch((err: any) => {
                    // error retrieving user document
                    return res.status(404).json(response(null, err, null));
                });
        }
    } else {
        // invalid token
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};

//--------
// PUT '/follow/:username'
//--------
exports.followUser = async (req: TypedRequestBody<{ username: string; followUser: string }>, res: Response) => {
    // WARNING: VERY SLOW
    // FIX: make this method to perform at max 2 queries
    // FIX: not working

    const alreadyFollowing = false;
    if (token) {
        // add user object id to inactive user followers and get inactive user ID in process (findOneAndUpdate())
        // add inactve user ID to following
        if (!alreadyFollowing) {
            const activeUserID: string = '62e94eb08976d58fe4e00dc4';
            User.findOneAndUpdate(
                { username: req.body.followUser },
                { $push: { followers: activeUserID } },
                { new: true },
            )
                .then((inactiveUser: any) => {
                    User.findOneAndUpdate(
                        { username: req.params.username },
                        { $push: { following: inactiveUser.data._id } },
                        { new: true },
                    )
                        .then((activeUser: any) => {
                            return res.status(200).json(response({ activeUser, inactiveUser }, null, null));
                        })
                        .catch((secondaryErr: any) => {
                            // TODO: correct status?
                            return res.status(400).json(response(inactiveUser, secondaryErr, null));
                        });
                })
                .catch((primaryErr: any) => {
                    // TODO: correct status?
                    return res.status(400).json(response(null, primaryErr, null));
                });
        } else {
            const activeUserID: string = '62e94eb08976d58fe4e00dc4';
            User.findOneAndUpdate(
                { username: req.body.followUser },
                { $pull: { followers: activeUserID } },
                { new: true },
            )
                .then((inactiveUser: any) => {
                    User.findOneAndUpdate(
                        { username: req.params.username },
                        { $pull: { following: inactiveUser.data._id } },
                        { new: true },
                    )
                        .then((activeUser: any) => {
                            return res.status(200).json(response({ activeUser, inactiveUser }, null, null));
                        })
                        .catch((secondaryErr: any) => {
                            // TODO: correct status?
                            return res.status(400).json(response(inactiveUser, secondaryErr, null));
                        });
                })
                .catch((primaryErr: any) => {
                    // TODO: correct status?
                    return res.status(400).json(response(null, primaryErr, null));
                });
        }
    } else {
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
    /*
    // query active user for _id
    const activeUser: ResponseDto = await getUserByUsername(req.params.username);
    if (activeUser.error) {
        res.status(500).json(activeUser);
        return;
    }
    // query user to follow for _id
    const inactiveUser: ResponseDto = await getUserByUsername(req.body.followUser);
    if (inactiveUser.error) {
        res.status(500).json(activeUser);
        return;
    }

    if (activeUser.data.following.includes(inactiveUser.data._id)) {
        // TODO: check for follower too?
        // unfollow user
        // define variables to store response data from the first updateOne() operation
        let errActiveUser: any = null;
        let writeOpResultActiveUser: any = null;

        // update active user following array with user to follow _id
        User.updateOne(
            { _id: activeUser.data._id },
            { $pull: { following: inactiveUser.data._id } },
            (err: any, writeOpResult: any) => {
                errActiveUser = err;
                writeOpResultActiveUser = writeOpResult;
            },
        );

        // update user to follow followers array with active user _id
        User.updateOne(
            { _id: inactiveUser.data._id },
            { $pull: { followers: activeUser.data._id } },
            (err: any, writeOpResult: any) => {
                let responseDto: ResponseDto = {
                    data: err || errActiveUser ? null : { writeOpResultActiveUser, writeOpResult },
                    error: err || errActiveUser ? { errActiveUser, err } : null,
                    meta: null,
                };
                if (err || errActiveUser) {
                    res.status(500).json(responseDto);
                } else {
                    res.status(200).json(responseDto);
                }
            },
        );
    } else {
        // follow user
        // define variables to store response data from the first updateOne() operation
        let errActiveUser: any = null;
        let writeOpResultActiveUser: any = null;

        // update active user following array with user to follow _id
        User.updateOne(
            { _id: activeUser.data._id },
            { $push: { following: inactiveUser.data._id } },
            (err: any, writeOpResult: any) => {
                errActiveUser = err;
                writeOpResultActiveUser = writeOpResult;
            },
        );

        // update user to follow followers array with active user _id
        User.updateOne(
            { _id: inactiveUser.data._id },
            { $push: { followers: activeUser.data._id } },
            (err: any, writeOpResult: any) => {
                let responseDto: ResponseDto = {
                    data: err || errActiveUser ? null : { writeOpResultActiveUser, writeOpResult },
                    error: err || errActiveUser ? { errActiveUser, err } : null,
                    meta: null,
                };
                if (err || errActiveUser) {
                    res.status(500).json(responseDto);
                } else {
                    res.status(200).json(responseDto);
                }
            },
        );
    }
	*/
};

//--------
// DELETE '/:username'
//--------
exports.deleteUser = async (
    req: TypedRequestBody<{ username: string; email: string; password: string }>,
    res: Response,
) => {
    // check for token
    if (token) {
        // pull hashed password from the database and check that the two passwords are different
        User.findOne({ username: req.params.username }, 'password')
            .then((user: any) => {
                verifyPassword(req.body.password, user.password.toString())
                    .then((passwordValidated: boolean) => {
                        if (passwordValidated) {
                            User.findOneAndDelete(
                                {
                                    _id: user._id,
                                    username: req.params.username,
                                    email: req.body.email,
                                },
                                (err: any, user: UserInterface) => {
                                    if (err) {
                                        return res.status(500).json(response(null, err, null));
                                    } else {
                                        return res.status(200).json(response(user, null, null));
                                    }
                                },
                            );
                        } else {
                            // password validation failed
                            // TODO: correct status?
                            return res.status(404).json(response(null, 'Incorrect password.', null));
                        }
                    })
                    .catch((err: any) => {
                        // bcrypt returned an error
                        // TODO: correct status?
                        return res.status(404).json(response(null, err, null));
                    });
            })
            .catch((err: any) => {
                // error retrieving the user
                // TODO: correct status?
                return res.status(404).json(response(null, err, null));
            });
    } else {
        // token is invalid
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};
