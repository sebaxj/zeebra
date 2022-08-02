/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { UserInterface, User } from '../models/user.model';
import { ResponseDto } from '../interfaces/responseDto.interface';
import { HydratedDocument, Types } from 'mongoose';

// TODO: clean up logic to only make one Dto response object per method
// TODO: change type any for res and rep to their respective types
// TODO: change queries to async calls?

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
    });

    // save new user document to User collection
    await newUser
        .save()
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
// PUT '/:username'
//--------
exports.putUser = async (req: any, res: any) => {
    User.updateOne(
        {
            username: req.params.username,
        },
        { $set: req.body, $currentDate: { lastModified: true } },
        { runValidators: false },
        (err: any, writeOpResult: any) => {
            const responseDto: ResponseDto = {
                data: err ? null : writeOpResult,
                error: err ? err : null,
                meta: null,
            };
            if (err) {
                res.status(500).json(responseDto);
            } else {
                res.status(200).json(responseDto);
            }
        },
    );
};

/**
 * Helper function to query the database for user information
 * based on username.
 * @param {string} username
 * @returns {Promise<UserInterface>}
 */
const getUserByUsername = async (username: string): Promise<ResponseDto> => {
    // perform query
    const result = await User.findOne(
        {
            username: username,
        },
        '_id username email firstName lastName location following followers likedPosts savedPosts',
    );

    let responseDto: ResponseDto = {
        data: result,
        error: null,
        meta: null,
    };

    return responseDto;
};

//--------
// GET '/:username'
//--------
exports.getUser = async (req: any, res: any) => {
    const responseDto: ResponseDto = await getUserByUsername(req.params.username);
    if (responseDto.error) {
        res.status(500).json(responseDto);
    } else {
        res.status(200).json(responseDto);
    }
};

//--------
// PUT '/follow/:username'
//--------
exports.followUser = async (req: any, res: any) => {
    // WARNING: VERY SLOW
    // FIX: make this method to perform at max 2 queries
    // TODO: differentiate return error for first user vs. second user (winston?)

    // query active user for _id
    User.find({ username: { $in: [req.params.username, req.body.username] } }, '_id following followers').then(
        async (users: UserInterface[]) => {
            if (users.length === 2) {
                // if there is no follower/followee relationship, create one
                if (users[0]._id && users[1]._id && !users[0].following.includes(users[1]._id)) {
                    users[0].following.push(users[1]._id);
                    users[1].followers.push(users[0]._id);
                } else if (users[0]._id && users[1]._id) {
                    // otherwise, remove the follower/followee relationship
                    users[0].following = users[0].following.filter((id) => id !== users[1]._id);
                    users[1].following = users[1].following.filter((id) => id !== users[0]._id);
                }
                // save changes to both users
                let error: any = null;
                await User.updateOne({ _id: users[0]._id }, { $set: { following: users[0].following } })
                    .then(async (writeOpResult1: any) => {
                        await User.updateOne({ _id: users[1]._id }, { $set: { followers: users[1].followers } })
                            .then((writeOpResult2: any) => {
                                const responseDto: ResponseDto = {
                                    data: writeOpResult1 && writeOpResult2,
                                    error: null,
                                    meta: null,
                                };
                                res.status(200).json(responseDto);
                            })
                            .catch((err2: any) => {
                                error = err2;
                            });
                    })
                    .catch((err1: any) => {
                        const responseDto: ResponseDto = {
                            data: null,
                            error: err1 && error,
                            meta: null,
                        };
                        res.status(500).json(responseDto);
                    });
            }
        },
    );
    /*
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
    User.findOneAndDelete(
        {
            username: req.params.username,
            password: req.body.password,
            email: req.body.email,
        },
        (err: any, user: UserInterface) => {
            let responseDto: ResponseDto = {
                data: err ? null : user,
                error: err ? err : null,
                meta: null,
            };
            if (err) {
                res.status(500).json(responseDto);
            } else {
                res.status(200).json(responseDto);
            }
        },
    );
};
