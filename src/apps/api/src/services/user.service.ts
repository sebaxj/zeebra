/**
 * Service for interacting with the user API
 */

import { MongooseError } from 'mongoose';
import { PromiseResult } from 'aws-sdk/lib/request';
import { OAuth2Client } from 'google-auth-library';
import * as bcrypt from 'bcrypt';
import crypto from 'crypto';
import AWS from 'aws-sdk';
import * as OneSignal from '@onesignal/node-onesignal';
import { AWS_REGION, AWS_S3_BUCKET, ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import { UserMapper } from '../mappers/user.mapper';
import { PasswordResetService } from './passwordReset.service';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { CloudfrontService } from './cloudfront.service';
import UserRepository from '../repository/user.repository';
import { ObjectId } from 'mongodb';

export default class UserService {
  userMapper: UserMapper;

  s3: AWS.S3;

  cloudFrontService: CloudfrontService;

  userRepository: UserRepository;

  onesignalClient: OneSignal.DefaultApi;

  constructor() {
    this.userMapper = new UserMapper();
    this.s3 = new AWS.S3({
      region: AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
    });
    this.cloudFrontService = new CloudfrontService();
    this.userRepository = new UserRepository(this.userMapper);
    this.onesignalClient = new OneSignal.DefaultApi(
      OneSignal.createConfiguration({
        authMethods: {
          app_key: {
            tokenProvider: { getToken: () => process.env.ONESIGNAL_API_KEY as string },
          },
        },
      }),
    );
  }

  /**
   * Private method to check if any blocked relationship exists between two users
   * or if the requested user is private and not followed
   * @param {string} requesterId - the id of the user making the request
   * @param {string} requestedId - the id of the user being requested
   * @returns {Promise<boolean>} - true if the requested user is unavailable to the requesting user
   */
  public checkBlockedOrPrivateUser(requesterId: string, requestedId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      Promise.all([
        this.userRepository.getUser({ _id: requestedId }),
        UserRelationship.find({
          $or: [
            { primaryUserId: requesterId, secondaryUserId: requestedId },
            { primaryUserId: requestedId, secondaryUserId: requesterId },
          ],
        })
          .lean()
          .exec(),
      ])
        .then((results) => {
          // check if user is private and there is no relationship
          if (results[0].private === true && results[1].length === 0) {
            Logger.warn(
              createLog(
                ErrorCode.USER_PRIVATE,
                `Requester ID: ${requesterId} Requested ID: ${requestedId}.`,
                'User is private',
              ),
            );
            return resolve(true);
          }

          // check if there is a blocked relationship
          results[1].forEach((relationship: IUserRelationship) => {
            if (relationship.blocked === true) {
              Logger.warn(
                createLog(
                  ErrorCode.BLOCKED_USER,
                  `Requester ID: ${requesterId} Requested ID: ${requestedId}.`,
                  'User is blocked.',
                ),
              );
              return resolve(true);
            }
          });

          // else, no blocked relationship and requester is not private requester is following them
          return resolve(false);
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, requestedId, err));
          return reject(err);
        });
    });
  }

  /**
   * Function to create a new user
   * @param {CreateNewUserDomain} createNewUserDomain - the domain for a user API request
   * @returns {Promise<UserEntity>} - the created user
   */
  public createNewUser(
    createNewUserDomain: UserTypes.CreateNewUserDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .createUnconfirmedUser(createNewUserDomain)
        .then((createdUser: UserTypes.UserResponseDomain) => {
          return resolve(createdUser);
        })
        .catch((err: string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to confirm a new user verification code and update their document
   * @param {string} userId
   * @param {string} code
   * @returns {Promise<UserResponseDomain>} user object
   */
  public confirmUser(userId: string, code: string): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // check that the code belongs to the user
      // if it does, update the user to be confirmed
      this.userRepository
        .checkVerificationCode(userId, code)
        .then((isMatch: boolean) => {
          if (!isMatch) return reject(new Error('Verification code does not match'));

          this.userRepository
            .confirmUser(userId)
            .then((updatedUser: UserTypes.UserResponseDomain) => {
              return resolve(updatedUser);
            });
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to login a user
   * @param {UserRequestDomain} userRequestDomain - the domain for a user API request
   * @returns {Promise<UserResponseDomain>}
   */
  public loginUser(
    userRequestDomain: UserTypes.UserRequestDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: userRequestDomain.username as string })
        .then((user: UserTypes.UserResponseDomain) => {
          // compare the password
          bcrypt
            .compare(userRequestDomain.password as string, user.password as string)
            .then((passwordValidated: boolean) => {
              if (passwordValidated === false) {
                Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, user._id, null));
                reject(ErrorCode.INVALID_PASSWORD);
              }
              return resolve(user);
            });
        })
        .catch((err: MongooseError | string) => {
          // error finding user or validating password
          Logger.error(
            createLog(
              `${ErrorCode.MONGOOSE_ERROR} or ${ErrorCode.BCRYPT_ERROR}`,
              `Username: ${userRequestDomain.username}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to using Google OAuth 2.0 to login a user
   * @returns {Promise<string>} promise which resolves to the Google sign-in URL
   */
  public getGoogleAuthURL(): Promise<string> {
    return new Promise((resolve, reject) => {
      // initialize oAuth2Client
      const oAuth2Client = new OAuth2Client(
        process.env.GOOGLE_AUTH_CLIENT_ID,
        process.env.GOOGLE_AUTH_CLIENT_SECRET,
        process.env.GOOGLE_AUTH_REDIRECT_URI,
      );

      // generate a URL with profile and email permissions
      const authorizeUrl: string = oAuth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: [
          'https://www.googleapis.com/auth/userinfo.profile',
          'https://www.googleapis.com/auth/userinfo.email',
        ],
        include_granted_scopes: true,
      });

      return resolve(authorizeUrl);
    });
  }

  /**
   * Function to either create a new user or log in a user from a GoogleUserDomain
   * @param {GoogleUserDomain} googleUserDomain
   * @returns {Promise<UserResponseDomain>} promise which resolves a user domain object
   */
  public handleGoogleAuthRedirect(
    googleUserDomain: UserTypes.GoogleUserDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // if user with email already exists, log them in
      this.userRepository
        .getUser({ email: googleUserDomain.email })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          return resolve(userResponseDomain);
        })
        .catch((err: string) => {
          if (err === ErrorCode.USER_NOT_FOUND) {
            // else, create a new user and log them in
            this.userRepository
              .createConfirmedUser({
                username: googleUserDomain.id,
                firstName: googleUserDomain.firstName,
                lastName: googleUserDomain.lastName,
                email: googleUserDomain.email,
                googleAuth: true,
                password: googleUserDomain.email + crypto.randomBytes(16).toString('hex') + 'A!',
              })
              .then((userResponseDomain: UserTypes.UserResponseDomain) => {
                return resolve(userResponseDomain);
              })
              .catch((err: string) => {
                Logger.error(
                  createLog(
                    ErrorCode.UNABLE_TO_CREATE_USER,
                    `Username: ${googleUserDomain.id}.`,
                    err,
                  ),
                );
                return reject(err);
              });
          } else {
            Logger.error(
              createLog(ErrorCode.MONGOOSE_ERROR, `Email: ${googleUserDomain.email}`, err),
            );
            return reject(err);
          }
        });
    });
  }

  /**
   * Function to get a user
   * @param {UserRequestDomain} userRequestDomain
   * @param {string} _id - the user ID
   * @returns {Promise<UserResponseFullDto | UserResponseRestrictedDto | null>}
   */
  public getUser(
    userRequestDomain: UserTypes.UserRequestDomain,
    _id: string,
  ): Promise<UserTypes.UserResponseFullDto | UserTypes.UserResponseRestrictedDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ _id: userRequestDomain._id as string })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          if (userResponseDomain._id === _id) {
            // return full user
            return resolve(this.userMapper.UserResponseDomainToFullDto(userResponseDomain));
          }

          // check if the requesting user has blocked the requested user
          this.checkBlockedOrPrivateUser(
            userRequestDomain._id as string,
            userResponseDomain._id,
          ).then((unavailableRequestedUser: boolean) => {
            if (unavailableRequestedUser === true) {
              // a blocked relationship exists or requested user is private and not followed
              return reject(ErrorCode.USER_UNAVAILABLE);
            }

            // user is not the requester user, return restricted user
            return resolve(this.userMapper.UserResponseDomainToRestrictedDto(userResponseDomain));
          });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, userRequestDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Function to search for a user
   * @param {string} queryString - the query string concatenated with '+' for spaces
   * @param {string} requestingUserId - the requesting user _id
   * @returns {Promise<UserResponseDomain[]>} users
   */
  public searchUsers(
    queryString: string,
    requestingUserId: string,
  ): Promise<UserTypes.UserResponseDomain[]> {
    return new Promise((resolve, reject) => {
      // aggregation pipeline to search for users using the autocomplete search index
      // for username or firstName or lastName, and then excluding the results which have
      // blocked the requesting user or the requesting user has blocked and limit the result to 8
      this.userRepository
        .getManyUsers([
          {
            $search: {
              index: 'autocomplete',
              compound: {
                should: [
                  {
                    autocomplete: {
                      query: queryString,
                      path: 'username',
                    },
                  },
                  {
                    autocomplete: {
                      query: queryString,
                      path: 'firstName',
                    },
                  },
                  {
                    autocomplete: {
                      query: queryString,
                      path: 'lastName',
                    },
                  },
                ],
                minimumShouldMatch: 1,
              },
            },
          },
          {
            $lookup: {
              from: 'user-relationships',
              let: { id: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $or: [
                            { $eq: ['$$id', '$primaryUserId'] },
                            { $eq: ['$$id', '$secondaryUserId'] },
                          ],
                        },
                        { $eq: ['$blocked', true] },
                        { $ne: ['$$id', { $toObjectId: requestingUserId }] },
                      ],
                    },
                  },
                },
              ],
              as: 'blocked_user',
            },
          },
          {
            $match: {
              blocked_user: {
                $eq: [],
              },
            },
          },
          {
            $limit: 8,
          },
        ])
        .then((users: UserTypes.UserResponseDomain[]) => {
          return resolve(users);
        })
        .catch((err: string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to get all users
   * @param {string} requestingUserId - the requesting user _id
   * @returns {Promise<UserResponseDomain[]>} users
   */
  public getAllUsers(requestingUserId: string): Promise<UserTypes.UserResponseDomain[]> {
    return new Promise((resolve, reject) => {
      // aggregation pipeline to search for users using the autocomplete search index
      // for username or firstName or lastName, and then excluding the results which have
      // blocked the requesting user or the requesting user has blocked and limit the result to 8
      this.userRepository
        .getManyUsers([
          {
            $match: {
              _id: {
                $ne: new ObjectId(requestingUserId),
              },
            },
          },
          {
            $lookup: {
              from: 'user-relationships',
              let: { id: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $or: [
                            { $eq: ['$$id', '$primaryUserId'] },
                            { $eq: ['$$id', '$secondaryUserId'] },
                          ],
                        },
                        { $eq: ['$blocked', true] },
                        { $ne: ['$$id', { $toObjectId: requestingUserId }] },
                      ],
                    },
                  },
                },
              ],
              as: 'blocked_user',
            },
          },
          {
            $match: {
              blocked_user: {
                $eq: [],
              },
            },
          },
        ])
        .then((users: UserTypes.UserResponseDomain[]) => {
          return resolve(users);
        })
        .catch((err: string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to change a user's profile picture
   * @param {UserRequestDomain} userRequestDomain - the domain for a user API request
   * @param {string} fileKey - the key of the file in S3
   * @returns {Promise<UserResponseDomain>}
   */
  public updateProfilePicture(
    userRequestDomain: UserTypes.UserRequestDomain,
    fileKey: string,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // update user profile picture
      this.userRepository
        .updateUser(
          { username: userRequestDomain.username as string },
          { profilePicture: fileKey },
          false,
        )
        .then((oldUserDomain: UserTypes.UserResponseDomain) => {
          // if profile picture is default, don't delete it
          if (oldUserDomain.profilePicture === 'default') {
            oldUserDomain.profilePicture = fileKey;
            return resolve(oldUserDomain);
          }

          // delete old profile picture
          // setup S3 client
          const params: AWS.S3.DeleteObjectsRequest = {
            Bucket: AWS_S3_BUCKET,
            Delete: {
              Objects: [
                { Key: 'profile-pictures/' + oldUserDomain.profilePicture + '-50' },
                { Key: 'profile-pictures/' + oldUserDomain.profilePicture + '-250' },
                { Key: 'profile-pictures/' + oldUserDomain.profilePicture + '-500' },
                { Key: 'profile-pictures/' + oldUserDomain.profilePicture + '-1000' },
              ],
            },
          };

          // delete profile picture
          const deletedProfilePictureResponse: Promise<void | PromiseResult<
            AWS.S3.DeleteObjectsOutput,
            AWS.AWSError
          >> = this.s3
            .deleteObjects(params)
            .promise()
            .catch((S3err: unknown) => {
              // error deleting the profile picture in S3
              Logger.error(
                createLog(
                  ErrorCode.AWS_ERROR,
                  `Profile Picture: ${oldUserDomain.profilePicture}.`,
                  S3err,
                ),
              );
            });

          // invalidate files
          const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
            this.cloudFrontService
              .invalidateFiles(process.env.AWS_CLOUDFRONT_DIST_ID as string, [
                /profile-pictures/ + (oldUserDomain.profilePicture as string) + '-50',
                /profile-pictures/ + (oldUserDomain.profilePicture as string) + '-250',
                /profile-pictures/ + (oldUserDomain.profilePicture as string) + '-500',
                /profile-pictures/ + (oldUserDomain.profilePicture as string) + '-1000',
              ])
              .catch((cloudFrontErr: unknown) => {
                // error deleting the posts and profile picture in CloudFront
                Logger.error(
                  createLog(
                    ErrorCode.AWS_ERROR,
                    `Profile Picture: ${oldUserDomain.profilePicture}.`,
                    cloudFrontErr,
                  ),
                );
              });

          // wait for all promises to resolve
          Promise.all([deletedProfilePictureResponse, cloudFrontResponse]).then(() => {
            // old profile picture deleted successfully
            Logger.info(
              createLog(
                'Deleted old profile picture and invalidated pictures in CloudFront.',
                `UserID: ${userRequestDomain._id}`,
                null,
              ),
            );
            oldUserDomain.profilePicture = fileKey;
            return resolve(oldUserDomain);
          });
        })
        .catch((err: MongooseError | string) => {
          // error retirieving user from the database or doesn't exist
          Logger.error(
            createLog(ErrorCode.UNABLE_TO_UPDATE_USER, `UserID ${userRequestDomain._id}.`, err),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to update a user
   * @param {UserRequestDomain} userRequestDomain - the domain for a user API request
   * @param {} updates - the updates to be made to the user
   * @returns {Promise<UserResponseDomain>}
   */
  public updateUser(
    userRequestDomain: UserTypes.UserRequestDomain,
    updates: UserTypes.UpdateUserRequestDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      if (updates.private === false) {
        // accept all pending follow requests
        this.userRepository.acceptAllFollowRequests(userRequestDomain._id as string).then();
      }
      // update user and return the result
      this.userRepository
        .updateUser({ _id: userRequestDomain._id as string }, updates, true)
        .then((updatedUserDomain: UserTypes.UserResponseDomain) => {
          return resolve(updatedUserDomain);
        })
        .catch((err: MongooseError) => {
          // error updating the user
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${userRequestDomain._id}.`, err),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to update a user password
   * @param {UserRequestDto} userRequestDomain
   * @param {string} newPassword
   * @returns {Promise<UserResponseDomain>}
   */
  public updateUserPassword(
    userRequestDomain: UserTypes.UserRequestDto,
    newPassword: string,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // get old password
      this.userRepository
        .getUser({
          _id: userRequestDomain._id as string,
        })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          // check if the password is validated
          bcrypt
            .compare(userRequestDomain.password as string, userResponseDomain.password as string)
            .then((passwordValidated: boolean) => {
              if (passwordValidated === false) {
                // incorrect old password
                Logger.warn(
                  createLog(ErrorCode.INVALID_PASSWORD, userRequestDomain._id as string, null),
                );
                return reject(ErrorCode.INVALID_PASSWORD);
              }

              if (userRequestDomain.password === newPassword) {
                // new password cannot be the same as the old password
                Logger.warn(
                  createLog(ErrorCode.DUPLICATE_PASSWORD, userRequestDomain._id as string, null),
                );
                return reject(ErrorCode.DUPLICATE_PASSWORD);
              }

              // update the password
              this.userRepository
                .updateUser(
                  {
                    _id: userRequestDomain._id as string,
                  },
                  { password: newPassword },
                  true,
                )
                .then((updatedUserDomain: UserTypes.UserResponseDomain) => {
                  return resolve(updatedUserDomain);
                });
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(
            createLog(ErrorCode.INTERNAL_ERROR, `User ID: ${userRequestDomain._id}`, err),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to request a password reset
   * @param {UserRequestDomain} userRequestDomain
   * @returns {Promise<UserPasswordResetResponseDomain>} token
   */
  public requestPasswordReset(
    userRequestDomain: UserTypes.UserRequestDomain,
  ): Promise<UserTypes.UserPasswordResetResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: userRequestDomain.username as string })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          if (userResponseDomain.googleAuth === true) {
            // can't reset password if using google auth
            Logger.error(
              createLog(ErrorCode.GOOGLE_AUTH_ERROR, `User ID: ${userResponseDomain._id}`, null),
            );
            return reject(ErrorCode.GOOGLE_AUTH_ERROR);
          }

          // create token
          const token: string = crypto.randomBytes(36).toString('hex');
          PasswordResetService.updateTokenAndReturn(userResponseDomain._id, token).then(
            (updatedToken: string) => {
              // return token
              return resolve({
                _id: userResponseDomain._id,
                username: userResponseDomain.username as string,
                firstName: userResponseDomain.firstName as string,
                lastName: userResponseDomain.lastName as string,
                phoneCountryCode: userResponseDomain.phoneCountryCode as string,
                phoneNumber: userResponseDomain.phoneNumber as string,
                token: updatedToken,
              });
            },
          );
        })
        .catch((err: MongooseError | string) => {
          Logger.error(
            createLog(ErrorCode.INTERNAL_ERROR, `Username: ${userRequestDomain.username}`, err),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to reset a user password
   * @param {UserPasswordResetRequestDomain} userPasswordResetRequestDomain
   * @returns {Promise<void>} void
   */
  public resetPassword(
    userPasswordResetRequestDomain: UserTypes.UserPasswordResetRequestDomain,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      PasswordResetService.getToken(
        userPasswordResetRequestDomain._id,
        userPasswordResetRequestDomain.token,
      )
        .then((tokenValidated: boolean) => {
          // check if token is valid
          if (tokenValidated === false) {
            // incorrect token
            Logger.warn(
              createLog(ErrorCode.INVALID_TOKEN, userPasswordResetRequestDomain.token, null),
            );
            return reject(ErrorCode.INVALID_TOKEN);
          }

          // update user password
          this.userRepository
            .updateUser(
              { _id: userPasswordResetRequestDomain._id },
              { password: userPasswordResetRequestDomain.password },
              true,
            )
            .then(() => {
              return resolve();
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(
            createLog(
              ErrorCode.INTERNAL_ERROR,
              `User ID: ${userPasswordResetRequestDomain._id}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to search followers for a user
   * @param {string} requestingUserId
   * @param {string[]} userIds to search for. If empty, search for all followers
   * @returns {Promise<UserRelationshipResponseDomain[]>} promise which resolves to true if the user is a follower
   */
  public searchFollowers(
    requestingUserId: string,
    userIds: string[],
  ): Promise<UserTypes.PopulatedFollowerRelationshipResponseDomain[]> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .searchFollowers(requestingUserId, userIds)
        .then(
          (populatedUserRelationships: UserTypes.PopulatedFollowerRelationshipResponseDomain[]) => {
            return resolve(populatedUserRelationships);
          },
        )
        .catch((err: MongooseError) => {
          // error retrieving user followers
          return reject(err.message);
        });
    });
  }

  /**
   * Function to search following for a user
   * @param {string} requestingUserId
   * @param {string[]} userIds to search for. If empty, search for all followers
   * @returns {Promise<UserRelationshipResponseDomain[]>} promise which resolves to true if the user is a follower
   */
  public searchFollowing(
    requestingUserId: string,
    userIds: string[],
  ): Promise<UserTypes.PopulatedFollowingRelationshipResponseDomain[]> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .searchFollowing(requestingUserId, userIds)
        .then(
          (
            populatedUserRelationships: UserTypes.PopulatedFollowingRelationshipResponseDomain[],
          ) => {
            return resolve(populatedUserRelationships);
          },
        )
        .catch((err: MongooseError) => {
          // error retrieving user followers
          return reject(err.message);
        });
    });
  }

  /**
   * Function to follow a user
   * @param {FollowUserRequestDomain} followUserDomain
   * @returns {Promise<UserRelationshipResponseDomain>} the user relationship response domain
   */
  public followUser(
    followUserDomain: UserTypes.FollowUserRequestDomain,
  ): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: followUserDomain.followUsername })
        .then((followUser: UserTypes.UserResponseDomain) => {
          this.userRepository
            .checkBlockedRelationship(followUserDomain._id, followUser._id)
            .then((unavailableRequestedUser: boolean) => {
              if (unavailableRequestedUser === true) {
                return reject(ErrorCode.USER_UNAVAILABLE);
              }

              // update and return the user relationship
              this.userRepository
                .updateUserRelationship(
                  { primaryUserId: followUserDomain._id, secondaryUserId: followUser._id },
                  { following: !followUser.private, pending: followUser.private },
                  true,
                )
                .then(
                  (userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain) => {
                    return resolve(userRelationshipResponseDomain);
                  },
                );
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, followUserDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Public function to accept a follow request
   * @param {FollowUserRequestDomain} followUserDomain
   * @returns {Promise<UserRelationshipResponseDomain>} promise which resolves with a user relationship object
   */
  public acceptFollowRequest(
    followUserDomain: UserTypes.FollowUserRequestDomain,
  ): Promise<UserTypes.UserRelationshipResponseDomain[]> {
    return new Promise((resolve, reject) => {
      // get both users
      this.userRepository
        .getManyUsers({
          $or: [{ username: followUserDomain.followUsername }, { _id: followUserDomain._id }],
        })
        .then((userDomains: UserTypes.UserResponseDomain[]) => {
          if (userDomains.length !== 2) {
            Logger.error(createLog(ErrorCode.USER_NOT_FOUND, followUserDomain.toString(), null));
            return reject(ErrorCode.USER_NOT_FOUND);
          }

          // extract users
          let requestedUser!: UserTypes.UserResponseDomain;
          let requestingUser!: UserTypes.UserResponseDomain;
          userDomains.forEach((userDomain: UserTypes.UserResponseDomain) => {
            if (userDomain._id === followUserDomain._id) {
              requestedUser = userDomain;
            } else if (userDomain.username === followUserDomain.followUsername) {
              requestingUser = userDomain;
            }
          });

          if (requestedUser === undefined || requestingUser === undefined) {
            Logger.error(createLog(ErrorCode.USER_NOT_FOUND, followUserDomain.toString(), null));
            return reject(ErrorCode.USER_NOT_FOUND);
          }

          // if active user is private, make two relationships
          if (requestedUser.private === true) {
            Promise.all([
              this.userRepository.updateUserRelationship(
                { primaryUserId: requestedUser._id, secondaryUserId: requestingUser._id },
                { following: true, pending: false, blocked: false },
                true,
              ),
              this.userRepository.updateUserRelationship(
                { primaryUserId: requestingUser._id, secondaryUserId: requestedUser._id },
                { following: true, pending: false, blocked: false },
                true,
              ),
            ]).then(
              (userRelationshipResponseDomains: UserTypes.UserRelationshipResponseDomain[]) => {
                return resolve(userRelationshipResponseDomains);
              },
            );
          } else {
            // else, update relationship to not pending
            this.userRepository
              .updateUserRelationship(
                {
                  primaryUserId: requestingUser._id,
                  secondaryUserId: requestedUser._id,
                  pending: true,
                  following: false,
                  blocked: false,
                },
                { following: true, pending: false, blocked: false },
                true,
              )
              .then((userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain) => {
                return resolve([userRelationshipResponseDomain]);
              });
          }
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, followUserDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Public method to reject a follow request
   * @param {FollowUserRequestDomain} followUserDomain
   * @returns {Promise<UserRelationshipResponseDomain>} promise which resolves with a user relationship object
   */
  public rejectFollowRequest(
    followUserDomain: UserTypes.FollowUserRequestDomain,
  ): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: followUserDomain.followUsername as string })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          this.userRepository
            .deleteUserRelationship({
              primaryUserId: userResponseDomain._id,
              secondaryUserId: followUserDomain._id,
              pending: true,
              following: false,
              blocked: false,
            })
            .then((deletedUserRelationship: UserTypes.UserRelationshipResponseDomain) => {
              return resolve(deletedUserRelationship);
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, followUserDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Function to unfollow a user
   * @param {FollowUserRequestDomain} followUserDomain
   * @returns {Promise<UserRelationshipResponseDomain>} the user relationship response domain
   */
  public unfollowUser(
    followUserDomain: UserTypes.FollowUserRequestDomain,
  ): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: followUserDomain.followUsername })
        .then((followUser: UserTypes.UserResponseDomain) => {
          this.userRepository
            .deleteUserRelationship({
              primaryUserId: followUserDomain._id,
              secondaryUserId: followUser._id,
              blocked: false,
            })
            .then((userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain) => {
              return resolve(userRelationshipResponseDomain);
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, followUserDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Functino to block a user
   * @param {BlockUserRequestDomain} blockUserDomain
   * @returns {Promise<UserRelationshipResponseDomain>} the user relationship response domain
   */
  public blockUser(
    blockUserDomain: UserTypes.BlockUserRequestDomain,
  ): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: blockUserDomain.blockUsername })
        .then((blockUser: UserTypes.UserResponseDomain) => {
          this.userRepository
            .checkBlockedRelationship(blockUserDomain._id, blockUser._id)
            .then((blockedRelationship: boolean) => {
              if (blockedRelationship === true) {
                // a blocked relationship exists
                return reject(ErrorCode.BLOCKED_USER);
              }

              // update and return the user relationship
              Promise.all([
                this.userRepository.updateUserRelationship(
                  { primaryUserId: blockUserDomain._id, secondaryUserId: blockUser._id },
                  { following: false, blocked: true, pending: false },
                  true,
                ),
                this.userRepository.deleteUserRelationship({
                  primaryUserId: blockUser._id,
                  secondaryUserId: blockUserDomain._id,
                  blocked: false,
                }),
              ]).then(
                (userRelationshipResponseDomains: UserTypes.UserRelationshipResponseDomain[]) => {
                  return resolve(
                    userRelationshipResponseDomains[0] as UserTypes.UserRelationshipResponseDomain,
                  );
                },
              );
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, blockUserDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Function to unblock a user
   * @param {BlockUserRequestDomain} blockUserDomain
   * @returns {Promise<UserRelationshipResponseDomain>} the user relationship response domain
   */
  public unblockUser(
    blockUserDomain: UserTypes.BlockUserRequestDomain,
  ): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: blockUserDomain.blockUsername })
        .then((unblockUser: UserTypes.UserResponseDomain) => {
          this.userRepository
            .deleteUserRelationship({
              primaryUserId: blockUserDomain._id,
              secondaryUserId: unblockUser._id,
            })
            .then((userRelationshipResponseDomain: UserTypes.UserRelationshipResponseDomain) => {
              return resolve(userRelationshipResponseDomain);
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, blockUserDomain.toString(), err));
          return reject(err);
        });
    });
  }

  /**
   * Function to report a user
   * @param {UserRequestDomain} reportUserRequestDomain
   * @returns {Promise<ReportUserResponseDomain>} the user report response domain
   */
  public reportUser(
    reportUserRequestDomain: UserTypes.ReportUserRequestDomain,
  ): Promise<UserTypes.ReportUserResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username: reportUserRequestDomain.username })
        .then((user: UserTypes.UserResponseDomain) => {
          // create new reported user object
          reportUserRequestDomain.userId = user._id;
          this.userRepository
            .checkBlockedRelationship(
              reportUserRequestDomain.reportedById,
              reportUserRequestDomain.userId,
            )
            .then((blockedRelationship: boolean) => {
              if (blockedRelationship === true) {
                // a blocked relationship exists
                return reject(ErrorCode.BLOCKED_USER);
              }
              this.userRepository
                .createReportedUserDocument(reportUserRequestDomain)
                .then((reportUserResponseDomain: UserTypes.ReportUserResponseDomain) => {
                  return resolve(reportUserResponseDomain);
                });
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(
            createLog(ErrorCode.INTERNAL_ERROR, reportUserRequestDomain.toString(), err),
          );
          return reject(err);
        });
    });
  }

  /**
   * Function to invite users to a location
   * @param {InviteUsersRequestDomain} inviteUsersRequestDomain
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  public inviteUsers(
    inviteUsersRequestDomain: UserTypes.InviteUsersRequestDomain,
  ): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // TODO: convert user lookup and follower relationship lookup into agggregation pipieline
      // translate requested usernames into user IDs
      this.userRepository
        .getManyUsers({
          $or: inviteUsersRequestDomain.inviteUsers.map((_id: string) => ({
            _id,
          })),
        })
        .then((userDomains: UserTypes.UserResponseDomain[]) => {
          // check that requested users are followers of the requesting user
          this.userRepository
            .getManyUserRelationships({
              primaryUserId: inviteUsersRequestDomain.userId,
              $or: userDomains.map((user: UserTypes.UserResponseDomain) => {
                return { secondaryUserId: user._id };
              }),
            })
            .then(async (userRelationshipDomains: UserTypes.UserRelationshipResponseDomain[]) => {
              // extract OneSignal User Ids from user domains
              const oneSignalUserIds: string[] = userDomains
                .filter((userDomain: UserTypes.UserResponseDomain) => {
                  const foundFollowing: UserTypes.UserRelationshipResponseDomain | undefined =
                    userRelationshipDomains.find(
                      (relationship: UserTypes.UserRelationshipResponseDomain) =>
                        relationship.secondaryUserId === userDomain._id,
                    );
                  return userDomain._id === foundFollowing?.secondaryUserId;
                })
                .map(
                  (userDomain: UserTypes.UserResponseDomain) => userDomain.onesignalId,
                ) as string[];

              // if (oneSignalUserIds.length === 0) return resolve(true);
              oneSignalUserIds.push('f8175ca0-1f91-4277-b3aa-e7c12267ff9f');

              // build notification
              const notification = new OneSignal.Notification();
              notification.app_id = process.env.ONESIGNAL_APP_ID as string;
              notification.contents = {
                en: `${
                  inviteUsersRequestDomain.location.public
                    ? inviteUsersRequestDomain.inviterName
                    : 'Someone'
                } invited you to ${
                  inviteUsersRequestDomain.location.properties.name ===
                  inviteUsersRequestDomain.location.properties.message
                    ? inviteUsersRequestDomain.location.properties.name
                    : `${inviteUsersRequestDomain.location.properties.message} at ${inviteUsersRequestDomain.location.properties.name}`
                }${inviteUsersRequestDomain.location.public ? '!' : ' \uD83D\uDC40'}`,
              };
              notification.headings = {
                en: 'Zeebra',
              };
              notification.buttons = [
                {
                  id: 'accept',
                  text: `Tell ${inviteUsersRequestDomain.inviterName} yes`,
                  icon: 'hand.thumbsup',
                },
                {
                  id: 'decline',
                  text: `Tell ${inviteUsersRequestDomain.inviterName} you can't make it`,
                  icon: 'hand.thumbdown',
                },
              ];

              // TODO: add invite to the database
              notification.data = {
                event: {
                  type: 'invite',
                  eventId: '1234567890',
                },
              };

              // send to OneSignal User Ids
              notification.include_player_ids = oneSignalUserIds;
              const response: OneSignal.CreateNotificationSuccessResponse =
                await this.onesignalClient.createNotification(notification);
              if (response.errors) return reject(response.errors);
              return resolve(true);
            });
        })
        .catch((err: MongooseError | string) => {
          if (typeof err === 'string') {
            Logger.error(
              createLog(
                ErrorCode.USER_NOT_FOUND,
                `Invite usernames: ${inviteUsersRequestDomain.inviteUsers} requested by user ID: ${inviteUsersRequestDomain.userId}`,
                err,
              ),
            );
            return reject(err);
          }
          Logger.error(
            createLog(
              ErrorCode.INTERNAL_ERROR,
              `Invite usernames: ${inviteUsersRequestDomain.inviteUsers} requested by user ID: ${inviteUsersRequestDomain.userId}`,
              err.name,
            ),
          );
          return reject(err.message);
        });
    });
  }

  /**
   * Function to delete a user
   * @param {UserRequestDomain} userRequestDomain
   * @returns {Promise<UserResponseDomain>} the user response domain
   */
  public deleteUser(
    userRequestDomain: UserTypes.UserRequestDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({
          _id: userRequestDomain._id as string,
          username: userRequestDomain.username as string,
        })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          // check if the password is validated
          bcrypt
            .compare(userRequestDomain.password as string, userResponseDomain.password as string)
            .then((passwordValidated: boolean) => {
              if (passwordValidated === false) {
                // incorrect old password
                Logger.warn(
                  createLog(ErrorCode.INVALID_PASSWORD, userRequestDomain._id as string, null),
                );
                return reject(ErrorCode.INVALID_PASSWORD);
              }

              // delete the user from database
              this.userRepository
                .deleteUser(userRequestDomain)
                .then((userResponseDomain: UserTypes.UserResponseDomain) => {
                  return resolve(userResponseDomain);
                });
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(
            createLog(ErrorCode.INTERNAL_ERROR, `User ID: ${userRequestDomain._id}`, err),
          );
          return reject(err);
        });
    });
  }
}
