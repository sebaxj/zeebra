/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

// import user model
import { IUser, User } from '../models/user.model';
import { IToken, Token } from '../models/token.model';
import { UserRelationship } from '../models/userRelationship.model';
import { Request, Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import { response } from '../interfaces/responseDto.interface';
import { signJWT, decodeJWT } from '../middleware/user.auth';
import { HydratedDocument, MongooseError } from 'mongoose';
import 'dotenv/config';
import {
  SALT_WORK_FACTOR,
  HttpStatus,
  MAX_COOKIE_AGE,
  ErrorCode,
  AWS_REGION,
  AWS_PROFILE_PICTURE_BUCKET,
  AWS_POSTS_BUCKET,
} from '../utils/constants';
import * as bcrypt from 'bcrypt';
import crypto from 'crypto';
import { sendEmail } from '../utils/emailer';
import { Logger, createLog } from '../utils/logger';
import { LikedPost } from '../models/likedPost.model';
import { SavedPost } from '../models/savedPost.model';
import { ReportedPost } from '../models/reportedPost.model';
import { IPost, Post } from '../models/post.model';
import AWS from 'aws-sdk';
import { IReportedUser, ReportedUser } from '../models/reportedUser.model';

//--------
// POST '/register'
//--------
// TODO: fix request type
export const createUser = async (req: any, res: Response) => {
  if (req.file === undefined) {
    Logger.error(createLog(ErrorCode.AWS_ERROR, `Profile picture couldn't be uploaded.`, null));
    return res.status(HttpStatus.BAD_REQUEST).json(response(null, 'Error uploading the profile picture to S3.', null));
  }
  // create new user object
  const newUser: HydratedDocument<IUser> = new User({
    profilePicture: req.file.location,
    username: req.body.username,
    password: req.body.password,
    email: req.body.email,
    firstName: req.body.firstName,
    lastName: req.body.lastName,
  });

  // save new user document to User collection
  newUser
    .save()
    .then((savedUser: IUser) => {
      // user created successfully
      // create JWT
      const token: string = signJWT(savedUser);
      res.cookie('jwt', token, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge: MAX_COOKIE_AGE,
      });
      // send email to user
      sendEmail(
        savedUser.email,
        'Welcome to the Social Network!',
        `Welcome to the Social Network, ${savedUser.firstName}! Confirm your account here:<br> ${
          process.env.BASE_URL + '/confirm-new?id=' + savedUser._id
        }`,
      )
        .then(() => {
          return res.status(HttpStatus.CREATED).json(response(savedUser, null, null));
        })
        .catch((err: undefined) => {
          // error sending email
          Logger.error(createLog(ErrorCode.SENDGRID_ERROR, `Username: ${savedUser.username}`, err));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(savedUser, err, null));
        });
    })
    .catch((err: MongooseError) => {
      // error saving the user
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${newUser.username}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
};

//--------
// PUT: '/confirm-new'
//--------
export const confirmNewUser = (req: Request, res: Response) => {
  if (req.body.jwt.id !== req.query.id) {
    // current user and user id in query do not match
    Logger.error(`Query user ID: ${req.query.id} does not match JWT ID: ${req.body.jwt.id}.`);
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  }

  // toggle "cofirmed" field to true
  User.findByIdAndUpdate(req.body.jwt.id, { $set: { confirmed: true } }, { runValidators: true, new: true })
    .then((updatedUser: IUser | null) => {
      if (updatedUser === null) {
        // user not found
        Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `User ID: ${req.body.jwt.id}.`, null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `User _id ${req.body.jwt.id} could not be found.`, null));
      }
      // user found and updated
      return res.status(HttpStatus.OK).json(response(updatedUser, null, null));
    })
    .catch((updatedUserErr: MongooseError) => {
      // error updating user
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, updatedUserErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, updatedUserErr, null));
    });
};

//--------
// GET '/login'
//--------
export const loginUser = async (
  req: TypedRequestBody<{ username: string; password: string; jwt: string }>,
  res: Response,
) => {
  // check for cookie
  if (req.cookies.jwt !== null) {
    // cookie found
    // verify cookie
    try {
      if (decodeJWT(req.cookies.jwt) !== undefined) {
        // cookie verified
        return res.status(HttpStatus.OK).json(response({ jwt: req.cookies.jwt }, null, null));
      }
    } catch (err: unknown) {
      // error decoding the token
      Logger.error(createLog(ErrorCode.JWT_DECODE_ERROR, `Error decoding JWT: ${req.cookies.jwt}.`, err));
    }
  }

  // if the token couldn't be decoded or wasn't found, continue with user login find user by username
  User.findOne({ username: req.body.username })
    .exec()
    .then((currentUser: IUser | null) => {
      if (currentUser === null) {
        // user not found
        Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.body.username}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
      } else {
        // user found
        // verify password
        bcrypt
          .compare(req.body.password, currentUser.password.toString())
          .then((passwordValidated: boolean) => {
            if (!passwordValidated) {
              // password not validated
              Logger.warn(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.body.username}.`, null));
              return res.status(HttpStatus.FORBIDDEN).json(response(null, 'Password not validated.', null));
            } else {
              // password validated
              // create JWT
              const token = signJWT(currentUser);
              res.cookie('jwt', token, {
                httpOnly: true,
                secure: true,
                sameSite: 'strict',
                maxAge: MAX_COOKIE_AGE,
              });
              return res.status(HttpStatus.OK).json(response(currentUser, null, null));
            }
          })
          .catch((validationErr: unknown) => {
            // error verifying password
            Logger.error(createLog(ErrorCode.BCRYPT_ERROR, `Username: ${req.body.username}.`, validationErr));
            return res.status(HttpStatus.FORBIDDEN).json(response(null, validationErr, null));
          });
      }
    })
    .catch((currentUserErr: MongooseError) => {
      // error finding user
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.body.username}`, currentUserErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, currentUserErr, null));
    });
};

//--------
// GET '/logout'
//--------
export const logoutUser = async (req: TypedRequestBody<{ null: null }>, res: Response) => {
  // clear JWT cookie
  res.clearCookie('jwt');
  // TODO: res.redirect('/user/login');
  return res.status(HttpStatus.OK).json(response(null, null, null));
};

//--------
// PUT '/:username/profile-picture'
//--------
export const updateProfilePicture = async (req: any, res: Response) => {
  // get the user document
  User.findOne({ username: req.params.username }, 'profilePicture')
    .exec()
    .then((user: IUser | any) => {
      if (user === null) {
        // user not found
        Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username ${req.body.jwt.username}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
      }
      // delete old profile picture
      // delete the post from AWS
      AWS.config.update({
        region: AWS_REGION,
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      });
      const s3 = new AWS.S3();
      const params: AWS.S3.Types.HeadObjectRequest = {
        Bucket: AWS_PROFILE_PICTURE_BUCKET,
        Key: user.profilePicture.split('/').pop(),
      };

      s3.deleteObject(params)
        .promise()
        .then(() => {
          // post deleted
          // save new profile picture link to user document
          user.set('profilePicture', req.file.location);
          user
            .save()
            .then((updatedUser: IUser | null) => {
              return res
                .status(HttpStatus.OK)
                .json(response({ profilePicture: updatedUser?.profilePicture }, null, null));
            })
            .catch((updatedUserErr: MongooseError) => {
              // error updating user
              Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username ${req.body.jwt.username}.`, updatedUserErr));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, updatedUserErr, null));
            });
        })
        .catch((S3DeletingErr: unknown) => {
          // error deleting the profile picture in S3
          Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${params.Key}.`, S3DeletingErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, S3DeletingErr, null));
        });
    })
    .catch((userErr: MongooseError) => {
      // error retirieving user from the databse
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID ${req.body.jwt.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// PUT '/:username'
//--------
export const updateUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username ${req.body.jwt.username}.`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // if username is not null, add the current username to list of previous usernames
    if (req.body.username !== undefined && req.body.username !== req.params.username) {
      req.body.previousUsernames = [req.params.username];
    }
    // update user and return the result
    User.findOneAndUpdate(
      {
        username: req.params.username,
      },
      { $set: req.body },
      { runValidators: true, new: true },
    )
      .exec()
      .then((savedUser: IUser | null) => {
        if (savedUser === null) {
          // user not updated/found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.params.username}.`, null));
          res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, 'User could not be updated.', null));
        } else {
          // user updated successfully
          // create new JWT
          const token: string = signJWT(savedUser);
          res.cookie('jwt', token, {
            httpOnly: true,
            secure: true,
            sameSite: 'strict',
            maxAge: MAX_COOKIE_AGE,
          });

          return res.status(HttpStatus.OK).json(response(savedUser, null, null));
        }
      })
      .catch((err: MongooseError) => {
        // error updating the user
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  }
};

//--------
// PUT '/:username/password'
//--------
export const updatePassword = (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username ${req.body.jwt.username}.`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // pull hashed password from the database and check that the two passwords are different
    User.findOne({ username: req.params.username }, 'password')
      .exec()
      .then((currentUser: IUser | any) => {
        if (currentUser === null) {
          // user not found
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        }
        bcrypt
          .compare(req.body.password, currentUser.password.toString())
          .then((passwordValidated: boolean) => {
            if (passwordValidated) {
              if (req.body.password === req.body.newPassword) {
                // new and old password can't match
                Logger.error(`New password can't match old password for user ${req.params.username}.`);
                return res
                  .status(HttpStatus.BAD_REQUEST)
                  .json(response(null, "New password can't be the same as the old password.", null));
              }
              // update password
              currentUser.set('password', req.body.newPassword);
              // save the updated password
              currentUser
                .save()
                .then((savedUser: IUser | null) => {
                  savedUser
                    ? res.status(HttpStatus.OK).json(response(currentUser, null, null)) // password updated successfully
                    : res
                        .status(HttpStatus.INTERNAL_SERVER_ERROR)
                        .json(response(null, 'User could not be saved.', null)); // password not updated
                  return;
                })
                .catch((err: MongooseError) => {
                  // error saving the user
                  Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username ${req.params.username}.`, err));
                  return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
                });
            } else {
              // password validation failed
              Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.params.username}.`, null));
              return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
            }
          })
          .catch((bcryptErr: unknown) => {
            // bcrypt returned an error
            Logger.error(createLog(ErrorCode.BCRYPT_ERROR, `Username: ${req.params.username}.`, bcryptErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, bcryptErr, null));
          });
      })
      .catch((err: MongooseError) => {
        // error retrieving the user
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  }
};

//--------
// PUT '/password-reset/reset?id=<userId>&token=<resetToken>'
//--------
// TODO: why can't TypedRequestBody be used here?
export const userResetPassword = (req: Request, res: Response) => {
  // get hashed token from the database
  Token.findOne({ userId: req.query.id }, ' token ')
    .lean()
    .exec()
    .then((token: IToken | null) => {
      if (token === null) {
        // token not found
        Logger.error(createLog('Password reset token not found.', `User ID: ${req.query.id}.`, null));
        return res.status(HttpStatus.UNAUTHORIZED).json(response(null, 'Token not found.', null));
      }

      // check that the token is valid
      bcrypt
        .compare(req.query.token as string, token.token.toString())
        .then(async (validated: boolean) => {
          if (validated === false) {
            // token not validated
            Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `User ID: ${req.query.id}.`, null));
            return res.status(HttpStatus.UNAUTHORIZED).json(response(null, 'Token not validated.', null));
          }

          // update password
          const password: string = await bcrypt.hash(req.body.password, SALT_WORK_FACTOR);
          User.findOneAndUpdate(
            { _id: req.query.id },
            { $set: { password: password } },
            { runValidators: true, new: true },
          )
            .lean()
            .exec()
            .then((savedUser: IUser | null) => {
              // password updated successfully
              // TODO: redirect('/user/login')
              return res.status(HttpStatus.OK).json(response(savedUser, null, null));
            })
            .catch((UserUpdateErr: MongooseError) => {
              // error updating the user
              Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.query.id}.`, UserUpdateErr));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, UserUpdateErr, null));
            });
        })
        .catch((bcryptErr: unknown) => {
          // bcrypt returned an error
          Logger.error(createLog(ErrorCode.BCRYPT_ERROR, `User ID: ${req.query.id}.`, bcryptErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, bcryptErr, null));
        });
    })
    .catch((tokenErr: MongooseError) => {
      // error retrieving the token
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.query.id}.`, tokenErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, tokenErr, null));
    });
};

//--------
// POST '/password-reset/request'
//--------
export const requestPasswordReset = (req: TypedRequestBody<{ email: string }>, res: Response) => {
  // check if user exists
  User.findOne({ email: req.body.email }, ' _id firstName ')
    .lean()
    .exec()
    .then((user: IUser | null) => {
      if (user === null) {
        // user not found
        Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `User email: ${req.body.email}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
      }
      // create token
      const token: string = crypto.randomBytes(36).toString('hex');
      Token.findOneAndUpdate(
        { userId: user._id },
        { $set: { token: token } },
        { upsert: true, runValidators: true, new: true },
      )
        .exec()
        .then(async (tokenResponse: unknown) => {
          // send email
          try {
            await sendEmail(
              req.body.email,
              'Pasword Reset Requested',
              `<strong>${user.firstName}, reset your password here: ${
                process.env.BASE_URL + '/user/password-reset/reset?id=' + user._id + '&token=' + token
              }</strong><br><br>`,
            );
            return res.status(HttpStatus.OK).json(response(tokenResponse, null, null));
          } catch (err: unknown) {
            // error sending email
            Logger.error(createLog(ErrorCode.SENDGRID_ERROR, `User email: ${req.body.email}.`, err));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
          }
        })
        .catch((tokenErr: MongooseError) => {
          // error storing the token in the database
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${user._id}.`, tokenErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, tokenErr, null));
        });
    })
    .catch((userErr: MongooseError) => {
      // error finding the user in the database
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User email: ${req.body.email}.`, userErr));
      return res.status(HttpStatus.NOT_FOUND).json(response(null, userErr, null));
    });
};

//--------
// GET '/:username'
//--------
// TODO: why can't TypedRequestBody be used here?
export const getUser = (req: Request, res: Response) => {
  if (req.body.jwt.username === req.params.username) {
    // return own profile
    const labelsToReturn =
      '_id profilePicture username email firstName lastName location private phoneCountryCode phoneNumber previousUsernames';
    User.findOne({ username: req.params.username }, labelsToReturn)
      .lean()
      .exec()
      .then((currentUser: IUser | null) => {
        if (currentUser === null) {
          // user not found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.params.username}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        }
        // user found successfully
        return res.status(HttpStatus.OK).json(response(currentUser, null, null));
      })
      .catch((err: MongooseError) => {
        // error retrieving user document
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  } else {
    // first get the requested user id
    const labelsToReturn = '_id profilePicture username email firstName lastName location private';
    User.findOne({ username: req.params.username }, labelsToReturn)
      .lean()
      .exec()
      .then(async (requestedUser: IUser | null) => {
        if (requestedUser === null) {
          // user not found
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        }

        try {
          // check for user relationship
          const requestedUserRelationship: IUser | any = await UserRelationship.findOne({
            primaryUserId: req.body.jwt.id,
            secondaryUserId: requestedUser._id,
          }).lean();
          if (requestedUserRelationship !== null && requestedUserRelationship.following === true) {
            // requested user has follower/following relationship with the current user
            return res.status(HttpStatus.OK).json(
              response(
                {
                  _id: requestedUser._id,
                  profilePicture: requestedUser.profilePicture,
                  username: requestedUser.username,
                  firstName: requestedUser.firstName,
                  lastName: requestedUser.lastName,
                  location: requestedUser.location,
                },
                null,
                null,
              ),
            );
          }
        } catch (requestedUserRelationshipErr: unknown) {
          // error retrieving user relationship
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Current user ID: ${req.body.jwt.id}. Requested user ID: ${requestedUser._id}.`,
              requestedUserRelationshipErr,
            ),
          );
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, requestedUserRelationshipErr, null));
        }

        // check if the requested user has blocked the current user
        try {
          const userRelationship: IUser | any = await UserRelationship.findOne({
            primaryUserId: req.body.jwt.id,
            secondaryUserId: requestedUser._id,
          }).lean();
          if (userRelationship !== null && userRelationship.blocked === true) {
            return res.status(HttpStatus.FORBIDDEN).json(response(null, 'User has blocked you.', null));
          }
        } catch (userRelationshipErr: unknown) {
          // error retrieving user relationship document
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Current user ID: ${req.body.jwt.id}. Requested user ID: ${requestedUser._id}.`,
              userRelationshipErr,
            ),
          );
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
        }

        // requested user is a stranger to the current user
        return res.status(HttpStatus.OK).json(
          response(
            {
              _id: requestedUser._id,
              profilePicture: requestedUser.profilePicture,
              username: requestedUser.username,
              firstName: requestedUser.firstName,
              lastName: requestedUser.lastName,
              private: requestedUser.private,
            },
            null,
            null,
          ),
        );
      })
      .catch((err: MongooseError) => {
        // error retrieving user document
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  }
};

//--------
// POST '/:username/follow'
//--------
// TODO: why can't TypedRequestBody be used here?
export const followUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.params.username}`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // check that the two usernames don't match
    if (req.body.followUser === req.params.username) {
      Logger.error(`User ${req.params.username} cannot follow themselves.`);
      return res.status(HttpStatus.BAD_REQUEST).json(response(null, 'Users cannot match.', null));
    }

    // pull the requested user document
    User.findOne({ username: req.body.followUser }, '_id private')
      .lean()
      .exec()
      .then(async (requestedUser: IUser | null) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username ${req.body.followUser}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        } else {
          // check if the requested user has blocked the current user
          const requestedUserRelationship = await UserRelationship.find({
            $or: [
              { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
              { primaryUserId: requestedUser._id, secondaryUserId: req.body.jwt.id },
            ],
          })
            .lean()
            .exec();
          if (requestedUserRelationship.some((doc) => doc.blocked === true)) {
            // requested user has blocked the current user or vice versa
            Logger.error(
              `Requested user ${req.body.followUser} has blocked the current user ${req.params.username} or vice versa.`,
            );
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, 'User has blocked you or you have blocked them.', null));
          } else {
            // else, create a relationship or (update pre-existing relationship)
            // between the current user and the requested user
            let setPending = false,
              setFollowing = false;
            requestedUser.private === true ? (setPending = true) : (setFollowing = true);
            UserRelationship.findOneAndUpdate(
              { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
              {
                $set: { pending: setPending, following: setFollowing },
              },
              { runValidators: true, new: true, upsert: true },
            )
              .exec()
              .then((currentUserRelationship: IUser | any) => {
                // return the updated or created user relationship
                return res.status(HttpStatus.OK).json(response(currentUserRelationship, null, null));
              })
              .catch((currentUserRelationshipErr: MongooseError) => {
                // error updating or creating user relationship
                Logger.error(
                  createLog(
                    ErrorCode.MONGOOSE_ERROR,
                    `Current user ID: ${req.body.jwt.id}. Requested user ID: ${requestedUser._id}.`,
                    currentUserRelationshipErr,
                  ),
                );
                return res
                  .status(HttpStatus.INTERNAL_SERVER_ERROR)
                  .json(response(null, currentUserRelationshipErr, null));
              });
          }
        }
      })
      .catch((requestedUserErr: MongooseError) => {
        // error retrieving requested user document
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, requestedUserErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// PUT '/:username/unfollow'
//--------
// TODO: why can't TypedRequestBody be used here?
export const unfollowUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.params.username}`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // check that the two usernames don't match
    if (req.body.unfollowUser === req.params.username) {
      Logger.error(`User ${req.params.username} cannot unfollow themselves.`);
      return res.status(HttpStatus.BAD_REQUEST).json(response(null, 'Users cannot match.', null));
    }

    // pull the requested user document
    User.findOne({ username: req.body.unfollowUser }, '_id')
      .lean()
      .exec()
      .then((requestedUser: IUser | null) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.body.unfollowUser}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        }
        // find the user relationship
        UserRelationship.findOneAndUpdate(
          { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
          { $set: { following: false } },
          { runValidators: true, new: true },
        )
          .exec()
          .then((currentUserRelationship: IUser | any) => {
            if (currentUserRelationship === null) {
              // relationship couldn't be found
              Logger.error(`Relationship not found for user ${req.body.jwt.id} and user ${requestedUser._id}.`);
              return res.status(HttpStatus.NOT_FOUND).json(response(null, 'Relationship not found.', null));
            } else {
              // return the updated (friendship deleted) relationship
              return res.status(HttpStatus.OK).json(response(currentUserRelationship, null, null));
            }
          })
          .catch((requestedUserRelationshipErr: MongooseError) => {
            // error finding the requested user relationship
            Logger.error(
              createLog(
                ErrorCode.MONGOOSE_ERROR,
                `Current user ID: ${req.body.jwt.id}. Requested user ID: ${requestedUser._id}.`,
                requestedUserRelationshipErr,
              ),
            );
            return res
              .status(HttpStatus.INTERNAL_SERVER_ERROR)
              .json(response(null, requestedUserRelationshipErr, null));
          });
      })
      .catch((requestedUserErr: MongooseError) => {
        // error retrieving requested user document
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.body.unfollowUser}.`, requestedUserErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// POST '/:username/block'
//--------
// TODO: why can't TypedRequestBody be used here?
export const blockUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.params.username}`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // pull the requested user document
    User.findOne({ username: req.body.blockUser }, '_id')
      .lean()
      .exec()
      .then(async (requestedUser: IUser | any) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.body.blockUser}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        } else {
          // check if the requested user and current user already have a relationship
          // if yes, update. If no, create
          UserRelationship.findOneAndUpdate(
            { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
            { $set: { following: false, blocked: true } },
            { upsert: true, runValidators: true, new: true },
          )
            .exec()
            .then((currentUserRelationship: IUser | any) => {
              // return the updated (friendship deleted) relationship
              return res.status(HttpStatus.OK).json(response(currentUserRelationship, null, null));
            })
            .catch((currentUserRelationshipErr: MongooseError) => {
              // error updating or creating the user relationship
              Logger.error(
                createLog(
                  ErrorCode.MONGOOSE_ERROR,
                  `Current user ID: ${req.body.jwt.id}. Requested user ID: ${requestedUser._id}.`,
                  currentUserRelationshipErr,
                ),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, currentUserRelationshipErr, null));
            });
        }
      })
      .catch((requestedUserErr: MongooseError) => {
        // error retrieving requested user document
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.body.unfollowUser}.`, requestedUserErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// PUT '/:username/unblock'
//--------
// TODO: why can't TypedRequestBody be used here?
export const unblockUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.params.username}`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // pull the requested user document
    User.findOne({ username: req.body.unblockUser }, '_id')
      .lean()
      .exec()
      .then((requestedUser: IUser | null) => {
        if (requestedUser === null) {
          // requested user couldn't be found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.body.unblockUser}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
        }
        // unblock the user relationship between the current user and requested user
        UserRelationship.findOneAndUpdate(
          { primaryUserId: req.body.jwt.id, secondaryUserId: requestedUser._id },
          { $set: { blocked: false } },
          { runValidators: true, new: true },
        )
          .exec()
          .then((currentUserRelationship: IUser | any) => {
            if (currentUserRelationship === null) {
              // relationship couldn't be found
              Logger.error(`relationship not found for user ${req.body.jwt.id} and user ${requestedUser._id}.`);
              return res.status(HttpStatus.NOT_FOUND).json(response(null, 'Relationship not found.', null));
            } else {
              // return the updated (friendship deleted) relationship
              return res.status(HttpStatus.OK).json(response(currentUserRelationship, null, null));
            }
          })
          .catch((requestedUserRelationshipErr: MongooseError) => {
            // error finding the requested user relationship
            Logger.error(
              createLog(
                ErrorCode.MONGOOSE_ERROR,
                `Current user ID: ${req.body.jwt.id}. Requested user ID: ${requestedUser._id}.`,
                requestedUserRelationshipErr,
              ),
            );
            return res
              .status(HttpStatus.INTERNAL_SERVER_ERROR)
              .json(response(null, requestedUserRelationshipErr, null));
          });
      })
      .catch((requestedUserErr: MongooseError) => {
        // error retrieving requested user document
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.body.unfollowUser}.`, requestedUserErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, requestedUserErr, null));
      });
  }
};

//--------
// POST '/:username/report'
//--------
export const reportUser = (req: Request, res: Response) => {
  // get user id from username
  User.findOne({ username: req.params.username }, '_id')
    .lean()
    .exec()
    .then((user: IUser | null) => {
      if (user === null) {
        // user not found
        Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.params.username}`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User not found.', null));
      }
      // create new reported user object
      const newReportedUser: HydratedDocument<IReportedUser> = new ReportedUser({
        userId: user._id,
        reportedById: req.body.jwt.id,
      });

      // save reported user document to database
      newReportedUser
        .save()
        .then((reportedUser: IReportedUser) => {
          // return the saved reported user document
          return res.status(HttpStatus.CREATED).json(response(reportedUser, null, null));
        })
        .catch((reportedUserErr: MongooseError) => {
          // error saving reported user document
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.params.reportedUserId}.`, reportedUserErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, reportedUserErr.message, null));
        });
    })
    .catch((userErr: MongooseError) => {
      // error retrieving user document
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr.message, null));
    });
};

//--------
// DELETE '/:username/delete'
//--------
// TODO: why can't TypedRequestBody be used here?
export const deleteUser = async (req: Request, res: Response) => {
  // check that user is logged in
  if (req.body.jwt.username !== req.params.username) {
    // user not logged in
    Logger.error(createLog(ErrorCode.VALIDATION_ERROR, `Username: ${req.params.username}`, null));
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  } else {
    // pull hashed password from the database and check that the two passwords are different
    User.findOne({ username: req.params.username }, 'password profilePicture')
      .exec()
      .then((currentUser: IUser | null) => {
        if (currentUser === null) {
          // user document could not be found
          Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username: ${req.params.username}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User could not be found.', null));
        }
        bcrypt
          .compare(req.body.password, currentUser.password.toString())
          .then((passwordValidated: boolean) => {
            if (passwordValidated) {
              // delete the user from the database (_id, username, and email are used for verification of the correct user)
              User.findOneAndDelete(
                {
                  _id: currentUser._id,
                  username: req.params.username,
                  email: req.body.email,
                },
                async (deletedUserErr: MongooseError, deletedUser: IUser) => {
                  if (deletedUser === null) {
                    // error deleting user
                    Logger.error(
                      createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, deletedUserErr),
                    );
                    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, deletedUserErr, null));
                  } else {
                    // user deleted successfully
                    // delete all user information
                    // TODO: delete all user comments and replys and reported comments and liked comments
                    const numRelationshipsDeleted = await UserRelationship.deleteMany({
                      primaryUserId: currentUser._id,
                    }).exec();
                    const userPosts: IPost[] | any = await Post.find({ owner: currentUser._id }, '_id media')
                      .lean()
                      .exec();
                    const userPostIds = userPosts
                      .map((post: any) => {
                        return post._id;
                      })
                      .filter(Boolean);
                    const numPostsDeleted = await Post.deleteMany({ owner: currentUser._id }).exec();
                    const numLikedPostDocumentsDeleted = await LikedPost.deleteMany({
                      postId: { $in: userPostIds },
                    }).exec();
                    const numSavedPostDocumentsDeleted = await SavedPost.deleteMany({
                      postId: { $in: userPostIds },
                    }).exec();
                    const numReportedPostDocumentsDeleted = await ReportedPost.deleteMany({
                      postId: { $in: userPostIds },
                    }).exec();
                    // extract post Key for S3
                    const profilePictureKey = currentUser.profilePicture.split('/').pop() as string;

                    // delete the posts and profile picture from AWS
                    AWS.config.update({
                      region: AWS_REGION,
                      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
                      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
                    });
                    const s3 = new AWS.S3();

                    // construct array of post keys to delete
                    const postKeys: AWS.S3.ObjectIdentifier[] = [];
                    for (let i = 0; i < userPosts.length; i++) {
                      postKeys.push({ Key: userPosts[i].media.split('/').pop() });
                      postKeys.push({ Key: userPosts[i].media.split('/').pop().replace('-50', '-250') });
                      postKeys.push({ Key: userPosts[i].media.split('/').pop().replace('-50', '-500') });
                      postKeys.push({ Key: userPosts[i].media.split('/').pop().replace('-50', '-1000') });
                    }

                    // paramaters for deleting posts
                    const deletePostsParams: AWS.S3.DeleteObjectsRequest = {
                      Bucket: AWS_POSTS_BUCKET,
                      Delete: {
                        Objects: postKeys,
                      },
                    };

                    // delete posts
                    s3.deleteObjects(deletePostsParams)
                      .promise()
                      .then((deletedPostsResponse) => {
                        const params: AWS.S3.Types.HeadObjectRequest = {
                          Bucket: AWS_PROFILE_PICTURE_BUCKET,
                          Key: profilePictureKey,
                        };

                        // find and delete profile picture
                        s3.headObject(params)
                          .promise()
                          .then(() => {
                            s3.deleteObject(params)
                              .promise()
                              .then((deletedProfilePictureResponse) => {
                                // post deleted
                                return res
                                  .status(HttpStatus.OK)
                                  .clearCookie('jwt')
                                  .json(
                                    response(
                                      {
                                        deletedUser,
                                        deletedProfilePictureResponse,
                                        deletedPostsResponse,
                                        numRelationshipsDeleted,
                                        numPostsDeleted,
                                        numLikedPostDocumentsDeleted,
                                        numSavedPostDocumentsDeleted,
                                        numReportedPostDocumentsDeleted,
                                        profilePicture: 'Profile picture deleted successfully.',
                                        userPosts: 'User posts deleted successfully.',
                                      },
                                      null,
                                      null,
                                    ),
                                  );
                              })
                              .catch((S3DeletingErr: unknown) => {
                                // error deleting the profile picture in S3
                                Logger.error(
                                  createLog(
                                    ErrorCode.AWS_ERROR,
                                    `Profile Picture: ${profilePictureKey}.`,
                                    S3DeletingErr,
                                  ),
                                );
                                return res
                                  .status(HttpStatus.INTERNAL_SERVER_ERROR)
                                  .clearCookie('jwt')
                                  .json(
                                    response(
                                      {
                                        deletedUser,
                                        deletedPostsResponse,
                                        numRelationshipsDeleted,
                                        numPostsDeleted,
                                        numLikedPostDocumentsDeleted,
                                        numSavedPostDocumentsDeleted,
                                        numReportedPostDocumentsDeleted,
                                        userPosts: 'User posts deleted successfully.',
                                      },
                                      S3DeletingErr,
                                      null,
                                    ),
                                  );
                              });
                          })
                          .catch((S3FindingErr: unknown) => {
                            // error finding the profile picture in S3
                            Logger.error(
                              createLog(ErrorCode.AWS_ERROR, `Profile Picture: ${profilePictureKey}.`, S3FindingErr),
                            );
                            return res
                              .status(HttpStatus.INTERNAL_SERVER_ERROR)
                              .clearCookie('jwt')
                              .json(
                                response(
                                  {
                                    deletedUser,
                                    deletedPostsResponse,
                                    numRelationshipsDeleted,
                                    numPostsDeleted,
                                    numLikedPostDocumentsDeleted,
                                    numSavedPostDocumentsDeleted,
                                    numReportedPostDocumentsDeleted,
                                    userPosts: 'User posts deleted successfully.',
                                  },
                                  S3FindingErr,
                                  null,
                                ),
                              );
                          });
                      })
                      .catch((S3DeletePostsErr: unknown) => {
                        // error deleting the user posts in S3
                        Logger.error(createLog(ErrorCode.AWS_ERROR, `User Posts: ${userPostIds}.`, S3DeletePostsErr));
                        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).clearCookie('jwt').json(
                          response(
                            {
                              deletedUser,
                              numRelationshipsDeleted,
                              numPostsDeleted,
                              numLikedPostDocumentsDeleted,
                              numSavedPostDocumentsDeleted,
                              numReportedPostDocumentsDeleted,
                            },
                            S3DeletePostsErr,
                            null,
                          ),
                        );
                      });
                  }
                },
              );
            } else {
              // password validation failed
              Logger.error(`Password validation failed for user ${req.params.username}.`);
              return res.status(HttpStatus.FORBIDDEN).json(response(null, 'Incorrect password.', null));
            }
          })
          .catch((passwordVerificationError: unknown) => {
            // bcrypt returned an error
            Logger.error(
              createLog(ErrorCode.BCRYPT_ERROR, `Username: ${req.params.username}.`, passwordVerificationError),
            );
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, passwordVerificationError, null));
          });
      })
      .catch((currentUserErr: MongooseError) => {
        // error retrieving the user
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.params.username}.`, currentUserErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, currentUserErr, null));
      });
  }
};
