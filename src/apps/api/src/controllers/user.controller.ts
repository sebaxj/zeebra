/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { UserInterface, User } from '../models/user.model';
import { ResponseDto, UNAUTHORIZED_ERROR, response } from '../interfaces/responseDto.interface';
import { HydratedDocument, Types } from 'mongoose';

// FIX: instead of this boolean, implemenent an auth middleware module to check for a JWT
const token = true;
const isMe = true;
const isFollowing = true;

// TODO: change type any for res and rep to their respective types
// TODO: types for mongoose err?
// TODO: change queries to async calls?
// TODO: change GET for logged in vs logged out
// TODO: password verifying
// TODO: add logging instead of console

//--------
// POST '/'
//--------
exports.createUser = async (req: any, res: any) => {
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
        .then(() => {
            return res.status(200).json(response(newUser.toJSON, null, null));
        })
        .catch((err: any) => {
            // TODO: what is corrrect error code?
            return res.status(500).json(response(null, err, null));
        });
};

//--------
// PUT '/:username'
//--------
exports.updateUser = async (req: any, res: any) => {
    if (token) {
        // if the password needs to be changes, first get the document and then save it again to trigger password hashing
        if (req.body.password !== null) {
            User.findOne({ username: req.params.username })
                .then((user: any) => {
                    user.password = req.body.password;
                    user.save()
                        .then(() => {
                            return res.status(200).json(response(user.toJSON, null, null));
                        })
                        .catch((err: any) => {
                            // TODO: what is corrrect error code?
                            return res.status(500).json(response(null, err, null));
                        });
                })
                .catch((err: any) => {
                    // TODO: what is corrrect error code?
                    return res.status(500).json(response(null, err, null));
                });
        } else {
            User.updateOne(
                {
                    username: req.params.username,
                },
                { $set: req.body, $currentDate: { lastModified: true } },
                { runValidators: true },
                (err: any, writeOpResult: any) => {
                    if (err) {
                        return res.status(500).json(response(null, err, null));
                    } else {
                        return res.status(200).json(response(writeOpResult, null, null));
                    }
                },
            );
        }
    } else {
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};

/**
 * Helper function to query the database for user information
 * based on username.
 * @param username {string
 * @param labelsToReturn {string}
 * @returns {Promise<any>}
 */
async function getUserByUsername(username: string, labelsToReturn: string): Promise<any> {
    return new Promise((resolve, reject) => {
        User.findOne({ username: username }, labelsToReturn)
            .then((user: any) => {
                resolve(user);
            })
            .catch((err: any) => {
                reject(err);
            });
    });
    /*
    const result = await User.findOne(
        {
            username: username,
        },
		labelsToReturn,
    ).catch((err) => {
        const responseDto: ResponseDto = {
            data: null,
            error: err,
            meta: null,
        };

        return responseDto;
    });

    const responseDto: ResponseDto = {
        data: result,
        error: null,
        meta: null,
    };

    return responseDto;
	*/
}

//--------
// GET '/:username'
//--------
exports.getUser = async (req: any, res: any) => {
    if (token) {
        if (isMe) {
            getUserByUsername(
                req.params.username,
                '_id username email firstName lastName following followers likedPosts savedPosts',
            )
                .then((user: UserInterface) => {
                    return res.status(200).json(response(user, null, null));
                })
                .catch((err: any) => {
                    return res.status(404).json(null, err, null);
                });
        } else {
            if (isFollowing) {
                getUserByUsername(req.params.username, '_id username firstName lastName following followers likedPosts')
                    .then((user: UserInterface) => {
                        res.status(200).json(response(user, null, null));
                    })
                    .catch((err: any) => {
                        return res.status(404).json(null, err, null);
                    });
            } else {
                // TODO: number of following/followers/likedPosts
                getUserByUsername(req.params.username, '_id username firstName lastName following followers likedPosts')
                    .then((user: UserInterface) => {
                        res.status(200).json(response(user, null, null));
                    })
                    .catch((err: any) => {
                        return res.status(404).json(null, err, null);
                    });
            }
        }
    } else {
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};

//--------
// PUT '/follow/:username'
//--------
exports.followUser = async (req: any, res: any) => {
    // WARNING: VERY SLOW
    // FIX: make this method to perform at max 2 queries
    // TODO: differentiate return error for first user vs. second user (winston?)
    // TODO: add token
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
exports.deleteUser = async (req: any, res: any) => {
    if (token) {
        User.findOneAndDelete(
            {
                username: req.params.username,
                password: req.body.password,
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
        // TODO: correct status?
        return res.status(404).json(response(null, UNAUTHORIZED_ERROR, null));
    }
};
