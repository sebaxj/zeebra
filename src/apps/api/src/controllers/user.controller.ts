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
import { HydratedDocument, MongooseError } from 'mongoose';
import 'dotenv/config';
import { SALT_WORK_FACTOR, HttpStatus, MAX_COOKIE_AGE, ErrorCode, AWS_REGION, AWS_S3_BUCKET } from '../utils/constants';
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
import { UserService } from '../services/user.service';
import { UserMapper } from '../mappers/user.mapper';
import { JwtService } from '../services/jwt.service';
import { EmailService } from '../services/email.service';
import { SmsService } from '../services/sms.service';

const userService = new UserService();
const userMapper = new UserMapper();
const jwtService = new JwtService();
const emailService = new EmailService();
const smsService = new SmsService();

//--------
// POST '/register'
//--------
export const createUser = async (req: Request, res: Response) => {
  try {
    // map the request body to the CreateNewUserDomain interface
    const newUserDomain: UserTypes.CreateNewUserDomain = userMapper.createNewUserDtoToDomain({
      username: req.body.username,
      password: req.body.password,
      email: req.body.email,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phoneCountryCode: req.body.phoneCountryCode,
      phoneNumber: req.body.phoneNumber,
      private: req.body.private || null,
    });

    // create the user
    const savedUserDomain: UserTypes.UserResponseDomain = await userService.createNewUser(newUserDomain);

    // create the JWT
    const jwtToken: string = jwtService.signJWT(savedUserDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // send sms to user
    await smsService.sendSmsToNewUser(
      ((savedUserDomain.phoneCountryCode as string) + savedUserDomain.phoneNumber) as string,
    );

    // return OK response
    return res
      .status(HttpStatus.CREATED)
      .json(response(userMapper.UserResponseDomainToFullDto(savedUserDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT: '/confirm-new'
//--------
export const confirmNewUser = async (req: Request, res: Response) => {
  try {
    if (req.body.jwt.id !== req.query.id) {
      // current user and user id in query do not match
      Logger.error(`Query user ID: ${req.query.id} does not match JWT ID: ${req.body.jwt.id}.`);
      return res.status(HttpStatus.UNAUTHORIZED).json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
    }

    // update user
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.confirmNewUserEmail(
      userMapper.userRequestDtoToDomain({ _id: req.body.jwt.id }),
    );

    // user found and updated
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    // error updating user
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/login'
//--------
export const loginUser = async (req: Request, res: Response) => {
  try {
    // attempt to login user
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.loginUser(
      userMapper.userRequestDtoToDomain({ username: req.body.username, password: req.body.password }),
    );

    // create JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/logout'
//--------
export const logoutUser = async (req: Request, res: Response) => {
  // clear JWT cookie
  res.clearCookie('jwt');
  // TODO: res.redirect('/user/login');
  return res.status(HttpStatus.OK).json(response(null, null, null));
};

//--------
// PUT '/:username/profile-picture'
//--------
export const updateProfilePicture = async (req: Request, res: Response) => {
  try {
    // upload new image to s3
    if (req.file === null) {
      return res
        .status(HttpStatus.BAD_REQUEST)
        .json(response(null, 'Error uploading the profile picture to S3.', null));
    }

    // update user profile picture
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.updateProfilePicture(
      userMapper.userRequestDtoToDomain({ _id: req.body.jwt.id }),
      (req.file as any).location,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    // error updating profile picture
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT '/:username'
//--------
export const updateUser = async (req: Request, res: Response) => {
  try {
    // if username is not null, add the current username to list of previous usernames
    if (req.body.username != null && req.body.username !== req.params.username) {
      req.body.previousUsernames = [req.params.username];
    }

    // update user
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.updateUser(
      userMapper.userRequestDtoToDomain({ _id: req.body.jwt.id as string, username: req.params.username as string }),
      req.body,
    );

    // create new JWT
    const jwtToken: string = jwtService.signJWT(userResponseDomain);
    res.cookie('jwt', jwtToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: MAX_COOKIE_AGE,
    });

    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT '/:username/password'
//--------
export const updatePassword = async (req: Request, res: Response) => {
  try {
    // update new password
    const userResponseDomain: UserTypes.UserResponseDomain = await userService.updateUserPassword(
      userMapper.userRequestDtoToDomain({
        _id: req.body.jwt.id,
        username: req.params.username as string,
        password: req.body.password,
      }),
      req.body.oldPassword,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.UserResponseDomainToFullDto(userResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// POST '/password-reset/request'
//--------
export const requestPasswordReset = async (req: Request, res: Response) => {
  try {
    // get password reset token
    const userPasswordResetDomain: UserTypes.UserPasswordResetResponseDomain = await userService.requestPasswordReset(
      userMapper.userRequestDtoToDomain({ email: req.body.email }),
    );

    // send email to user
    await emailService.sendPasswordResetEmail(userPasswordResetDomain);

    // return OK response
    return res.status(HttpStatus.OK).json(response('OK', null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT '/password-reset/reset?id=<userId>&token=<resetToken>'
//--------
export const userResetPassword = async (req: Request, res: Response) => {
  try {
    // reset user password
    await userService.resetPassword(
      userMapper.userPasswordResetRequestDtoToDomain({
        _id: req.query.id as string,
        token: req.query.token as string,
        password: req.body.password,
      }),
    );

    // return OK response
    return res.status(HttpStatus.OK).json(response('OK', null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/:username'
//--------
export const getUser = async (req: Request, res: Response) => {
  try {
    // get user
    const userResponseDto: UserTypes.UserResponseFullDto | UserTypes.UserResponseRestrictedDto | null =
      await userService.getUserAndReturn(
        userMapper.userRequestDtoToDomain({ username: req.params.username as string }),
        req.body.jwt.id,
      );

    // return OK response
    return res.status(HttpStatus.OK).json(response(userResponseDto, null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// POST '/:username/follow'
//--------
export const followUser = async (req: Request, res: Response) => {
  try {
    // follow user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain = await userService.followUser(
      userMapper.followUserRequestDtoToDomain({ _id: req.body.jwt.id, followUsername: req.params.username as string }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT '/:username/unfollow'
//--------
export const unfollowUser = async (req: Request, res: Response) => {
  try {
    // unfollow user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain = await userService.unfollowUser(
      userMapper.followUserRequestDtoToDomain({ _id: req.body.jwt.id, followUsername: req.params.username as string }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// POST '/:username/block'
//--------
export const blockUser = async (req: Request, res: Response) => {
  try {
    // block user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain = await userService.blockUser(
      userMapper.blockUserRequestDtoToDomain({ _id: req.body.jwt.id, blockUsername: req.params.username as string }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT '/:username/unblock'
//--------
export const unblockUser = async (req: Request, res: Response) => {
  try {
    // unblock user
    const userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain = await userService.unblockUser(
      userMapper.blockUserRequestDtoToDomain({ _id: req.body.jwt.id, blockUsername: req.params.username as string }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.userRelationshipResponseDomainToDto(userRelationshipResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// POST '/:username/report'
//--------
export const reportUser = async (req: Request, res: Response) => {
  try {
    // report user
    const userReportResponseDomain: UserTypes.ReportUserResponseDomain = await userService.reportUser(
      userMapper.reportUserRequestDtoToDomain({
        username: req.params.username as string,
        reportedById: req.body.jwt.id,
      }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(userMapper.reportUserResponseDomainToDto(userReportResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// DELETE '/:username/delete'
//--------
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
                    const userPosts: IPost[] | any = await Post.find({ owner: currentUser._id }, '_id mediaKey')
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
                      postKeys.push({ Key: 'posts/' + userPosts[i].mediaKey + '-50' });
                      postKeys.push({ Key: 'posts/' + userPosts[i].mediaKey + '-250' });
                      postKeys.push({ Key: 'posts/' + userPosts[i].mediaKey + '-500' });
                      postKeys.push({ Key: 'posts/' + userPosts[i].mediaKey + '-1000' });
                    }

                    // paramaters for deleting posts
                    const deletePostsParams: AWS.S3.DeleteObjectsRequest = {
                      Bucket: AWS_S3_BUCKET,
                      Delete: {
                        Objects: postKeys,
                      },
                    };

                    // delete posts
                    s3.deleteObjects(deletePostsParams)
                      .promise()
                      .then((deletedPostsResponse) => {
                        const params: AWS.S3.Types.HeadObjectRequest = {
                          Bucket: AWS_S3_BUCKET,
                          Key: 'profile-pictures/' + profilePictureKey,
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
