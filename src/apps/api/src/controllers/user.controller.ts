/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { UserInterface, User } from '../models/user.model';
import { Request, Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import { UNAUTHORIZED_ERROR, response } from '../interfaces/responseDto.interface';
import { HydratedDocument, Error, Document } from 'mongoose';
import { verifyPassword } from '../middleware/user.auth';
import 'dotenv/config';
import * as jwt from 'jsonwebtoken';

// TODO: abstract token sign to a function

const maxAge = 3 * 60 * 60; // 3 hours

//--------
// POST '/register'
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
            if (savedUser === null) {
                // user not saved
                // TODO: correct status?
                return res.status(500).json(response(null, 'User could not be created.', null));
            } else {
                // user created successfully
                // create JWT
                // TODO: what to store in the token?
                const token = jwt.sign(
                    {
                        id: savedUser._id,
                        username: savedUser.username,
                        email: savedUser.email,
                        firstName: savedUser.firstName,
                        lastName: savedUser.lastName,
                        blockedUsers: savedUser.blockedUsers,
                        followRequests: savedUser.followRequests,
                        following: savedUser.following,
                        followers: savedUser.followers,
                        likePosts: savedUser.likePosts,
                        savePosts: savedUser.savePosts,
                    },
                    process.env.JWT_SECRET as string,
                    {
                        expiresIn: maxAge, // 3hrs
                    },
                );
                res.cookie('jwt', token, {
                    httpOnly: true,
                    secure: true,
                    sameSite: 'strict',
                    maxAge: maxAge * 1000,
                });
                return res.status(201).json(response(savedUser, null, null));
            }
        })
        .catch((err: Error) => {
            // error saving the user
            // TODO: what is corrrect error code?
            return res.status(500).json(response(null, err, null));
        });
};

//--------
// GET '/login'
//--------
exports.loginUser = async (
    req: TypedRequestBody<{ username: string; password: string; jwt: string }>,
    res: Response,
) => {
    // check for cookie
    if (req.cookies.jwt) {
        // cookie found
        // verify cookie
        try {
            const decodedToken = jwt.verify(req.cookies.jwt, process.env.JWT_SECRET as string);
            if (decodedToken) {
                // cookie verified
                return res.status(200).json(response(decodedToken, null, null)).redirect('/');
            } else {
                // cookie not verified
                return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
            }
        } catch (err: any) {
            // error decoding the token
            return res.status(500).json(response(null, err, null));
        }
    } else {
        // find user by username
        User.findOne({ username: req.body.username })
            .then((currentUser: any) => {
                if (currentUser === null) {
                    // user not found
                    // TODO: correct status?
                    return res.status(401).json(response(null, 'User not found.', null));
                } else {
                    // user found
                    // verify password
                    verifyPassword(req.body.password, currentUser.password.toString())
                        .then((passwordValidated: boolean) => {
                            if (!passwordValidated) {
                                // password not validated
                                // TODO: correct status?
                                return res.status(401).json(response(null, 'Password not validated.', null));
                            } else {
                                // password validated
                                // create JWT
                                // TODO: what to store in the token?
                                const token = jwt.sign(
                                    {
                                        id: currentUser._id,
                                        username: currentUser.username,
                                        email: currentUser.email,
                                        firstName: currentUser.firstName,
                                        lastName: currentUser.lastName,
                                        blockedUsers: currentUser.blockedUsers,
                                        followRequests: currentUser.followRequests,
                                        following: currentUser.following,
                                        followers: currentUser.followers,
                                        likePosts: currentUser.likePosts,
                                        savePosts: currentUser.savePosts,
                                    },
                                    process.env.JWT_SECRET as string,
                                    {
                                        expiresIn: maxAge, // 3hrs
                                    },
                                );
                                res.cookie('jwt', token, {
                                    httpOnly: true,
                                    secure: true,
                                    sameSite: 'strict',
                                    maxAge: maxAge * 1000,
                                });
                                return res.status(200).json(response(currentUser, null, null));
                            }
                        })
                        .catch((validationErr: Error) => {
                            // error verifying password
                            // TODO: correct status?
                            return res.status(500).json(response(null, validationErr, null));
                        });
                }
            })
            .catch((currentUserErr: Error) => {
                // error finding user
                // TODO: correct status?
                return res.status(500).json(response(null, currentUserErr, null));
            });
    }
};

//--------
// GET '/logout'
//--------
exports.logoutUser = async (req: TypedRequestBody<{}>, res: Response) => {
    // clear JWT cookie
    res.clearCookie('jwt');
    // res.redirect('/user/login');
    return res.status(200).json(response(null, null, null));
};

//--------
// PUT '/:username'
//--------
exports.updateUser = async (req: Request, res: Response) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        // if username is not null, add the current username to list of previous usernames
        if (req.body.username !== null && req.body.username !== req.params.username)
            req.body.previousUsernames = [req.params.username];
        // update user and return the result
        User.findOneAndUpdate(
            {
                username: req.params.username,
            },
            { $set: req.body, $currentDate: { lastModified: true } },
            { runValidators: true, new: true },
        )
            .then((savedUser: any) => {
                if (savedUser === null) {
                    // user not updated/found
                    res.status(500).json(response(null, 'User could not be updated.', null));
                } else {
                    // user updated successfully
                    // create new JWT
                    // TODO: what to store in the token?
                    const token = jwt.sign(
                        {
                            id: savedUser._id,
                            username: savedUser.username,
                            email: savedUser.email,
                            firstName: savedUser.firstName,
                            lastName: savedUser.lastName,
                            blockedUsers: savedUser.blockedUsers,
                            followRequests: savedUser.followRequests,
                            following: savedUser.following,
                            followers: savedUser.followers,
                            likePosts: savedUser.likePosts,
                            savePosts: savedUser.savePosts,
                        },
                        process.env.JWT_SECRET as string,
                        {
                            expiresIn: maxAge, // 3hrs
                        },
                    );
                    res.cookie('jwt', token, {
                        httpOnly: true,
                        secure: true,
                        sameSite: 'strict',
                        maxAge: maxAge * 1000,
                    });

                    return res.status(200).json(response(savedUser, null, null));
                }
            })
            .catch((err: Error) => {
                // error updating the user
                return res.status(500).json(response(null, err, null));
            });
    }
};

//--------
// PUT '/password/:username'
//--------
exports.updatePassword = async (
    req: TypedRequestBody<{ username: string; password: string; newPassword: string; jwt: any }>,
    res: Response,
) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        // pull hashed password from the database and check that the two passwords are different
        User.findOne({ username: req.params.username }, 'password')
            .then((currentUser: any) => {
                if (currentUser === null) {
                    // user not found
                    // TODO: correct status?
                    return res.status(500).json(response(null, 'User not found.', null));
                }
                verifyPassword(req.body.password, currentUser.password.toString())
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
                            currentUser.set('password', req.body.newPassword);
                            // save the updated password
                            currentUser
                                .save()
                                .then((savedUser: Document<any> | null) => {
                                    savedUser
                                        ? res.status(200).json(response(currentUser, null, null)) // password updated successfully
                                        : res.status(500).json(response(null, 'User could not be saved.', null)); // password not updated
                                    return;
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
    }
};

//--------
// GET '/:username'
//--------
exports.getUser = async (req: TypedRequestBody<{ username: string; jwt: any }>, res: Response) => {
    if (req.body.jwt.username === req.params.username) {
        // return own profile
        const labelsToReturn =
            '_id username email firstName lastName location private phoneCountryCode phoneNumber jsonWebToken blockedUsers followRequests following followers likedPosts savedPosts previousUsernames';
        User.findOne({ username: req.params.username }, labelsToReturn)
            .lean()
            .then((currentUser: any) => {
                currentUser
                    ? res.status(200).json(response(currentUser, null, null)) // user found successfully
                    : res.status(500).json(response(null, 'User not found.', null)); // user not found
                return;
            })
            .catch((err: Error) => {
                // error retrieving user document
                return res.status(404).json(response(null, err, null));
            });
    } else if (req.body.jwt.following.includes(req.params.username)) {
        // requested user has follower/following relationship with the current user
        const labelsToReturn = '_id username firstName lastName location blockedUsers following followers likedPosts';
        User.findOne({ username: req.params.username }, labelsToReturn)
            .lean()
            .then((requestedUser: any) => {
                requestedUser
                    ? res.status(200).json(response(requestedUser, null, null)) // user found successfully
                    : res.status(500).json(response(null, 'User not found.', null)); // user not found
                return;
            })
            .catch((err: Error) => {
                // error retrieving user document
                return res.status(404).json(response(null, err, null));
            });
    } else {
        // requested user is a stranger to the current user
        const labelsToReturn = '_id username firstName lastName private blockedUsers following followers';
        User.findOne({ username: req.params.username }, labelsToReturn)
            .lean()
            .then((requestedUser: any) => {
                // if user is blocked, return null
                // TODO: clean up the logic of comparing ObjectId's
                if (requestedUser.blockedUsers.toString().includes(req.body.jwt.id)) {
                    return res.status(200).json(response(null, 'User is blocked.', null));
                } else if (requestedUser === null) {
                    // user not found
                    return res.status(500).json(response(null, 'User not found.', null));
                }
                // user found successfully
                return res.status(200).json(response(requestedUser, null, null));
            })
            .catch((err: Error) => {
                // error retrieving user document
                return res.status(404).json(response(null, err, null));
            });
    }
};

//--------
// PUT '/follow/:username'
//--------
exports.followUser = async (
    req: TypedRequestBody<{ username: string; followUser: string; jwt: any }>,
    res: Response,
) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        let requestedUser: any = await User.findOne({ username: req.body.followUser }, '_id private blockedUsers')
            .lean()
            .catch((requestedUserErr: Error) => {
                // error retrieving user document
                // TODO: correct status?
                return res.status(404).json(response(null, requestedUserErr, null));
            });
        if (
            requestedUser === null ||
            req.body.jwt.blockedUsers.includes(requestedUser._id) ||
            requestedUser.blockedUsers.toString().includes(req.body.jwt.id)
        ) {
            // user is't found or is blocked
            return res.status(404).json(response(null, 'User not found.', null));
        }
        if (requestedUser.private === true) {
            // if requested user is private, add the active user to the follow requests of the requested user
            User.findOneAndUpdate(
                { username: req.body.followUser },
                { $push: { followRequests: req.body.jwt.id } },
                { runValidators: true, new: true },
            )
                .then((updatedRequestedUser: any) => {
                    updatedRequestedUser
                        ? res.status(200).json(response(updatedRequestedUser, null, null)) // user updated successfully
                        : res.status(500).json(response(null, 'User could not be updated.', null)); // user not updated
                    return;
                })
                .catch((updatedRequestedUserErr: Error) => {
                    // error retrieving user document
                    // TODO: correct status?
                    return res.status(404).json(response(null, updatedRequestedUserErr, null));
                });
        } else {
            // if the user is public, create a following/follower relationship
            // first update the requested user
            User.findOneAndUpdate(
                { username: req.body.followUser },
                { $push: { followers: req.body.jwt.id } },
                { runValidators: true, new: true },
            )
                .then((updatedRequestedUser: any) => {
                    if (updatedRequestedUser === null) {
                        // error updating user document
                        return res.status(500).json(response(null, 'User could not be updated.', null));
                    }
                    // then update the current user
                    User.findOneAndUpdate(
                        { username: req.params.username },
                        { $push: { following: updatedRequestedUser._id } },
                        { runValidators: true, new: true },
                    )
                        .then((currentUser: any) => {
                            if (currentUser === null) {
                                // error updating user document
                                // TODO: correct status?
                                return res.status(404).json(response(null, 'User not found.', null));
                            }
                            // user updated successfully
                            // create new JWT
                            // TODO: what to store in the token?
                            const token = jwt.sign(
                                {
                                    id: currentUser._id,
                                    username: currentUser.username,
                                    email: currentUser.email,
                                    firstName: currentUser.firstName,
                                    lastName: currentUser.lastName,
                                    blockedUsers: currentUser.blockedUsers,
                                    followRequests: currentUser.followRequests,
                                    following: currentUser.following,
                                    followers: currentUser.followers,
                                    likePosts: currentUser.likePosts,
                                    savePosts: currentUser.savePosts,
                                },
                                process.env.JWT_SECRET as string,
                                {
                                    expiresIn: maxAge, // 3hrs
                                },
                            );
                            res.cookie('jwt', token, {
                                httpOnly: true,
                                secure: true,
                                sameSite: 'strict',
                                maxAge: maxAge * 1000,
                            });
                            // both users updated successfully
                            return res.status(200).json(response({ currentUser, updatedRequestedUser }, null, null));
                        })
                        .catch((currentUserErr: Error) => {
                            // error adding inactive user ID to active user document
                            // TODO: correct status?
                            return res.status(500).json(response(null, currentUserErr, null));
                        });
                })
                .catch((requestedUserErr: Error) => {
                    // error adding active user ID to inactive user document
                    // TODO: correct status?
                    return res.status(500).json(response(null, requestedUserErr, null));
                });
        }
    }
};

//--------
// PUT '/unfollow/:username'
//--------
exports.unfollowUser = async (
    req: TypedRequestBody<{ username: string; unfollowUser: string; jwt: any }>,
    res: Response,
) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        // remove current user from the followers list of the requested user
        User.findOneAndUpdate(
            { username: req.body.unfollowUser },
            { $pull: { followers: req.body.jwt.id } },
            { runValidators: true, new: true },
        )
            .then((updatedRequestedUser: any) => {
                if (updatedRequestedUser === null) {
                    // error updating user document
                    return res.status(500).json(response(null, 'User could not be updated.', null));
                }
                // remove the requested user from the following list of the current user
                User.findOneAndUpdate(
                    { username: req.params.username },
                    { $pull: { following: updatedRequestedUser._id } },
                    { runValidators: true, new: true },
                )
                    .then((currentUser: any) => {
                        if (currentUser === null) {
                            // error updating user document
                            // TODO: correct status?
                            return res.status(404).json(response(null, 'User not found.', null));
                        }
                        // user updated successfully
                        // create new JWT
                        // TODO: what to store in the token?
                        const token = jwt.sign(
                            {
                                id: currentUser._id,
                                username: currentUser.username,
                                email: currentUser.email,
                                firstName: currentUser.firstName,
                                lastName: currentUser.lastName,
                                blockedUsers: currentUser.blockedUsers,
                                followRequests: currentUser.followRequests,
                                following: currentUser.following,
                                followers: currentUser.followers,
                                likePosts: currentUser.likePosts,
                                savePosts: currentUser.savePosts,
                            },
                            process.env.JWT_SECRET as string,
                            {
                                expiresIn: maxAge, // 3hrs
                            },
                        );
                        res.cookie('jwt', token, {
                            httpOnly: true,
                            secure: true,
                            sameSite: 'strict',
                            maxAge: maxAge * 1000,
                        });
                        // both users updated successfully
                        return res.status(200).json(response({ currentUser, updatedRequestedUser }, null, null));
                    })
                    .catch((currentUserErr: Error) => {
                        // error removing inactive user ID from active user document
                        // TODO: correct status?
                        return res.status(500).json(response(null, currentUserErr, null));
                    });
            })
            .catch((requestedUserErr: Error) => {
                // error removing active user ID from inactive user document
                // TODO: correct status?
                return res.status(500).json(response(null, requestedUserErr, null));
            });
    }
};

//--------
// PUT '/block/:username'
//--------
exports.blockUser = async (req: TypedRequestBody<{ username: string; blockUser: string; jwt: any }>, res: Response) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        // first remove the currect user from the list of followers of the requested user
        // and also return the _id of the requested user
        User.findOneAndUpdate(
            { username: req.body.blockUser },
            { $pull: { followers: req.body.jwt.id } },
            { runValidators: true, new: true },
        )
            .then((requestedUser: any) => {
                if (requestedUser === null) {
                    // error updating user document
                    return res.status(500).json(response(null, 'User could not be updated.', null));
                }
                // remove the blocked user from the list of following of the current user
                // and add the blocked user to the list of blocked users
                User.findOneAndUpdate(
                    { username: req.params.username },
                    { $pull: { following: requestedUser._id }, $push: { blockedUsers: requestedUser._id } },
                    { runValidators: true, new: true },
                )
                    .then((currentUser: any) => {
                        if (currentUser === null) {
                            // error updating user document
                            // TODO: correct status?
                            return res.status(404).json(response(null, 'User not found.', null));
                        }
                        // user updated successfully
                        // create new JWT
                        // TODO: what to store in the token?
                        const token = jwt.sign(
                            {
                                id: currentUser._id,
                                username: currentUser.username,
                                email: currentUser.email,
                                firstName: currentUser.firstName,
                                lastName: currentUser.lastName,
                                blockedUsers: currentUser.blockedUsers,
                                followRequests: currentUser.followRequests,
                                following: currentUser.following,
                                followers: currentUser.followers,
                                likePosts: currentUser.likePosts,
                                savePosts: currentUser.savePosts,
                            },
                            process.env.JWT_SECRET as string,
                            {
                                expiresIn: maxAge, // 3hrs
                            },
                        );
                        res.cookie('jwt', token, {
                            httpOnly: true,
                            secure: true,
                            sameSite: 'strict',
                            maxAge: maxAge * 1000,
                        });
                        // user updated successfully
                        return res.status(200).json(response(currentUser, null, null));
                    })
                    .catch((currentUserErr: Error) => {
                        // error adding inactive user ID to active user document
                        // TODO: correct status?
                        return res.status(500).json(response(null, currentUserErr, null));
                    });
            })
            .catch((requestedUserErr: Error) => {
                // error querying inactive user ID
                // TODO: correct status?
                return res.status(500).json(response(null, requestedUserErr, null));
            });
    }
};

//--------
// PUT '/unblock/:username'
//--------
exports.unblockUser = async (
    req: TypedRequestBody<{ username: string; unblockUser: string; jwt: any }>,
    res: Response,
) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        // first query for the id of the requested user
        User.findOne({ username: req.body.unblockUser }, '_id')
            .lean()
            .then((requestedUser: any) => {
                if (requestedUser === null) {
                    // error finding user document
                    return res.status(500).json(response(null, 'Requested user could not be found.', null));
                }
                // remove the blocked user from the list of blocked users of the current user
                User.findOneAndUpdate(
                    { username: req.params.username },
                    { $pull: { blockedUsers: requestedUser._id } },
                    { runValidators: true, new: true },
                )
                    .then((currentUser: any) => {
                        if (currentUser === null) {
                            // error updating user document
                            // TODO: correct status?
                            return res.status(404).json(response(null, 'User not found.', null));
                        }
                        // user updated successfully
                        // create new JWT
                        // TODO: what to store in the token?
                        const token = jwt.sign(
                            {
                                id: currentUser._id,
                                username: currentUser.username,
                                email: currentUser.email,
                                firstName: currentUser.firstName,
                                lastName: currentUser.lastName,
                                blockedUsers: currentUser.blockedUsers,
                                followRequests: currentUser.followRequests,
                                following: currentUser.following,
                                followers: currentUser.followers,
                                likePosts: currentUser.likePosts,
                                savePosts: currentUser.savePosts,
                            },
                            process.env.JWT_SECRET as string,
                            {
                                expiresIn: maxAge, // 3hrs
                            },
                        );
                        res.cookie('jwt', token, {
                            httpOnly: true,
                            secure: true,
                            sameSite: 'strict',
                            maxAge: maxAge * 1000,
                        });
                        // user updated successfully
                        return res.status(200).json(response(currentUser, null, null));
                    })
                    .catch((currrentUserErr: Error) => {
                        // error removing inactive user ID from active user document
                        // TODO: correct status?
                        return res.status(500).json(response(null, currrentUserErr, null));
                    });
            })
            .catch((requestedUserErr: Error) => {
                // error querying inactive user ID
                // TODO: correct status?
                return res.status(500).json(response(null, requestedUserErr, null));
            });
    }
};

//--------
// DELETE '/:username'
//--------
exports.deleteUser = async (
    req: TypedRequestBody<{ username: string; email: string; password: string; jwt: any }>,
    res: Response,
) => {
    // check that user is logged in
    if (req.body.jwt.username !== req.params.username) {
        // user not logged in
        // TODO: correct status?
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    } else {
        // pull hashed password from the database and check that the two passwords are different
        User.findOne({ username: req.params.username }, 'password')
            .then((currentUser: any) => {
                if (currentUser === null) {
                    // error finding user document
                    return res.status(500).json(response(null, 'User could not be found.', null));
                }
                verifyPassword(req.body.password, currentUser.password.toString())
                    .then((passwordValidated: boolean) => {
                        if (passwordValidated) {
                            // delete the user from the database (_id, username, and email are used for verification of the correct user)
                            User.findOneAndDelete(
                                {
                                    _id: currentUser._id,
                                    username: req.params.username,
                                    email: req.body.email,
                                },
                                (deletedUserErr: Error, deletedUser: UserInterface) => {
                                    deletedUserErr
                                        ? res.status(500).json(response(null, deletedUserErr, null)) // error deleting user
                                        : res.status(200).clearCookie('jwt').json(response(deletedUser, null, null)); // user deleted successfully
                                    return;
                                },
                            );
                        } else {
                            // password validation failed
                            // TODO: correct status?
                            return res.status(404).json(response(null, 'Incorrect password.', null));
                        }
                    })
                    .catch((passwordVerificationError: Error) => {
                        // bcrypt returned an error
                        // TODO: correct status?
                        return res.status(404).json(response(null, passwordVerificationError, null));
                    });
            })
            .catch((currentUserErr: Error) => {
                // error retrieving the user
                // TODO: correct status?
                return res.status(404).json(response(null, currentUserErr, null));
            });
    }
};
