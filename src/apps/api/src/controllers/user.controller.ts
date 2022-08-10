/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { UserInterface, User } from '../models/user.model';
import { Request, Response } from 'express';
import { UNAUTHORIZED_ERROR, response } from '../interfaces/responseDto.interface';
import { HydratedDocument, Error, Document, ObjectId } from 'mongoose';
import { verifyPassword } from '../middleware/user.auth';

const token = true;
const isMe = true;

// FIX: instead of this boolean, implemenent an auth middleware module to check for a JWT
// TODO: add logging instead of console
// TODO: add block and unblock
// TODO: if username changes, add previous username to array of previous usernames
// TODO: add follow request functionality if a user is private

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
        .then((savedUser: Document<any> | null) => {
            // user saved successfully
            return res.status(200).json(response(savedUser, null, null));
        })
        .catch((err: Error) => {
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
            .then((savedUser: Document<any> | null) => {
                // user updated successfully
                return res.status(200).json(response(savedUser, null, null));
            })
            .catch((err: Error) => {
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
                                .then((savedUser: Document<any> | null) => {
                                    return res.status(200).json(response(savedUser, null, null));
                                })
                                .catch((err: Error) => {
                                    // TODO: correct status?
                                    return res.status(500).json(response(null, err, null));
                                });
                        } else {
                            // password validation failed
                            // TODO: correct status?
                            return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
                        }
                    })
                    .catch((err: Error) => {
                        // bcrypt returned an error
                        // TODO: correct status?
                        return res.status(404).json(response(null, err, null));
                    });
            })
            .catch((err: Error) => {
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
                .catch((err: Error) => {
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
                .catch((err: Error) => {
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
    if (token) {
        const activeUserID = '62f37c142c14ae1c2d1e678e';
        User.findOneAndUpdate({ username: req.body.followUser }, { $push: { followers: activeUserID } }, { new: true })
            .then((inactiveUser: any) => {
                User.findOneAndUpdate(
                    { username: req.params.username },
                    { $push: { following: inactiveUser._id } },
                    { new: true },
                )
                    .then((activeUser: any) => {
                        return res.status(200).json(response({ activeUser, inactiveUser }, null, null));
                    })
                    .catch((activeUserErr: Error) => {
                        // error adding inactive user ID to active user document
                        // TODO: correct status?
                        return res.status(500).json(response(null, activeUserErr, null));
                    });
            })
            .catch((inactiveUserErr: Error) => {
                // error adding active user ID to inactive user document
                // TODO: correct status?
                return res.status(500).json(response(null, inactiveUserErr, null));
            });
    } else {
        // invalid token
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};

//--------
// PUT '/unfollow/:username'
//--------
exports.unfollowUser = async (req: TypedRequestBody<{ username: string; unfollowUser: string }>, res: Response) => {
    // TODO:
    if (token) {
        const activeUserID = '62f37c142c14ae1c2d1e678e';
        User.findOneAndUpdate(
            { username: req.body.unfollowUser },
            { $pull: { followers: activeUserID } },
            { new: true },
        )
            .then((inactiveUser: any) => {
                User.findOneAndUpdate(
                    { username: req.params.username },
                    { $pull: { following: inactiveUser._id } },
                    { new: true },
                )
                    .then((activeUser: any) => {
                        return res.status(200).json(response({ activeUser, inactiveUser }, null, null));
                    })
                    .catch((activeUserErr: Error) => {
                        // error removing inactive user ID from active user document
                        // TODO: correct status?
                        return res.status(500).json(response(null, activeUserErr, null));
                    });
            })
            .catch((inactiveUserErr: Error) => {
                // error removing active user ID from inactive user document
                // TODO: correct status?
                return res.status(500).json(response(null, inactiveUserErr, null));
            });
    } else {
        // invalid token
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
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
                                (err: Error, user: UserInterface) => {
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
                    .catch((err: Error) => {
                        // bcrypt returned an error
                        // TODO: correct status?
                        return res.status(404).json(response(null, err, null));
                    });
            })
            .catch((err: Error) => {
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
