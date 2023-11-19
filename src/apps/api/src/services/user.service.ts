import { MongooseError } from 'mongoose';
import { PromiseResult } from 'aws-sdk/lib/request';
import * as bcrypt from 'bcrypt';
import AWS from 'aws-sdk';
import * as OneSignal from '@onesignal/node-onesignal';
import { AWS_REGION, AWS_S3_BUCKET, ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import CloudfrontService from './cloudfront.service';
import UserRepository from '../repository/user.repository';
import UserMapper from '../mappers/user.mapper';
import { Service } from 'typedi';
import {
  CreateNewUserDto,
  UpdateUserRequestDto,
  UserResponseFullDto,
  UserResponseRestrictedDto,
} from '../types/user.types';
import { UserEntity } from '../models/user.model';
import { ObjectId } from 'mongodb';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
} from '../types/verificationCode.types';
import { UserRelationshipEntity } from '../models/userRelationship.model';
import { ReportedUserEntity } from '../models/reportedUser.model';

@Service()
export default class UserService {
  private readonly s3: AWS.S3;
  private readonly onesignalClient: OneSignal.DefaultApi;

  constructor(
    private readonly cloudFrontService: CloudfrontService,
    private readonly userRepository: UserRepository,
  ) {
    this.s3 = new AWS.S3({
      region: AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
    });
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

  public getUserById(
    requestingUserId: string,
    _id: string,
  ): Promise<UserResponseRestrictedDto | UserResponseFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUserAggregation([
          {
            $match: {
              _id: {
                $eq: new ObjectId(_id),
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
            $limit: 1,
          },
        ])
        .then((userEntity: UserEntity[]) => {
          if (userEntity.length === 0) {
            return reject(ErrorCode.USER_NOT_FOUND);
          }
          return resolve(
            requestingUserId === _id
              ? UserMapper.userEntityToFullResponseDto(userEntity.pop()!)
              : UserMapper.userEntityToRestrictedResponseDto(userEntity.pop()!),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.INTERNAL_ERROR,
              `User ID: ${_id} Requesting by User ID: ${requestingUserId}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public findPhoneNumber(createVerificationCodeDto: CreateVerificationCodeDto): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser(createVerificationCodeDto)
        .then(() => {
          return reject(new Error('Phone Number already exists'));
        })
        .catch(() => {
          return resolve(true);
        });
    });
  }

  public createVerificationCode(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .createVerificationCode(createVerificationCodeDto)
        .then((code: string) => {
          return resolve(code);
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Couldn't create verification code for Phone Number: ${createVerificationCodeDto.phoneNumber} Phone Country Code: ${createVerificationCodeDto.phoneCountryCode}.`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  public verifyCode(createVerificationCodeDto: CheckVerificationCodeDto): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .findAndUpdateVerificationCode(createVerificationCodeDto, { verified: true })
        .then((confirmed: boolean) => {
          return resolve(confirmed);
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Couldn't verify phone number: +${createVerificationCodeDto.phoneCountryCode} ${createVerificationCodeDto.phoneNumber} with code ${createVerificationCodeDto.code}.`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public creatUser(createNewUserDto: CreateNewUserDto): Promise<UserResponseFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .findVerificationCode({
          phoneNumber: createNewUserDto.phoneNumber,
          phoneCountryCode: createNewUserDto.phoneCountryCode,
          verified: true,
        })
        .then(() => {
          // create new user if phone number is valid
          this.userRepository
            .createUser(createNewUserDto)
            .then((createdUser: UserEntity) => {
              return resolve(UserMapper.userEntityToFullResponseDto(createdUser));
            })
            .catch((err: MongooseError) => {
              return reject(err);
            });
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public loginUser(username: string, password: string): Promise<UserResponseFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username })
        .then((user: UserEntity) => {
          // compare the password
          bcrypt.compare(password, user.password).then((passwordValidated: boolean) => {
            if (!passwordValidated) {
              Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, String(user.id), null));
              return reject(new Error(ErrorCode.INVALID_PASSWORD));
            }
            return resolve(user);
          });
        })
        .catch((err: MongooseError) => {
          // error finding user or validating password
          Logger.error(
            createLog(
              `${ErrorCode.MONGOOSE_ERROR} or ${ErrorCode.BCRYPT_ERROR}`,
              `Username: ${username}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public updateProfilePicture(userId: string, fileKey: string): Promise<UserResponseFullDto> {
    return new Promise((resolve, reject) => {
      // update user profile picture
      this.userRepository
        .updateUser({ _id: userId }, { profilePicture: fileKey }, false)
        .then((oldUserEntity: UserEntity) => {
          // if profile picture is default, don't delete it
          if (oldUserEntity.profilePicture === 'default') {
            const newUserEntity = oldUserEntity;
            newUserEntity.profilePicture = fileKey;
            return resolve(newUserEntity);
          }

          // delete old profile picture
          // setup S3 client
          const params: AWS.S3.DeleteObjectsRequest = {
            Bucket: AWS_S3_BUCKET,
            Delete: {
              Objects: [
                { Key: `profile-pictures/${oldUserEntity.profilePicture}-50` },
                { Key: `profile-pictures/${oldUserEntity.profilePicture}-250` },
                { Key: `profile-pictures/${oldUserEntity.profilePicture}-500` },
                { Key: `profile-pictures/${oldUserEntity.profilePicture}-1000` },
              ],
            },
          };

          // delete profile picture
          const deletedProfilePictureResponse: Promise<void | PromiseResult<
            AWS.S3.DeleteObjectsOutput,
            AWS.AWSError
          >> = this.s3.deleteObjects(params).promise();

          // invalidate files
          const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
            this.cloudFrontService.invalidateFiles(process.env.AWS_CLOUDFRONT_DIST_ID as string, [
              `/profile-pictures/${oldUserEntity.profilePicture}-50`,
              `/profile-pictures/${oldUserEntity.profilePicture}-250`,
              `/profile-pictures/${oldUserEntity.profilePicture}-500`,
              `/profile-pictures/${oldUserEntity.profilePicture}-1000`,
            ]);

          // wait for all promises to resolve
          Promise.allSettled([deletedProfilePictureResponse, cloudFrontResponse]).then(
            (response) => {
              if (response[0].status === 'rejected') {
                Logger.error(
                  createLog(
                    'Error occured while deleting profile pictures in S3.',
                    `UserID: ${userId}, Profile Picture: ${oldUserEntity.profilePicture}.`,
                    response[0].reason,
                  ),
                );
              } else if (response[1].status === 'rejected') {
                Logger.error(
                  createLog(
                    'Error occured while invalidating profile pictures in CloudFront.',
                    `UserID: ${userId}, Profile Picture: ${oldUserEntity.profilePicture}.`,
                    response[1].reason,
                  ),
                );
              }
              // old profile picture deleted successfully
              const newUserEntity = oldUserEntity;
              newUserEntity.profilePicture = fileKey;
              return resolve(newUserEntity);
            },
          );
        })
        .catch((err: MongooseError) => {
          // error retirieving user from the database or doesn't exist
          Logger.error(createLog(ErrorCode.UNABLE_TO_UPDATE_USER, `UserID ${userId}.`, err));
          return reject(err);
        });
    });
  }

  public updateUser(userId: string, updates: UpdateUserRequestDto): Promise<UserResponseFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .updateUser({ _id: userId }, updates, true)
        .then((userEntity: UserEntity) => {
          return resolve(UserMapper.userEntityToFullResponseDto(userEntity));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.UNABLE_TO_UPDATE_USER, `UserID ${userId}.`, err));
          return reject(err);
        });
    });
  }

  public searchUsers(
    requestingUserId: string,
    queryString: string,
  ): Promise<UserResponseRestrictedDto[]> {
    return new Promise((resolve, reject) => {
      // aggregation pipeline to search for users using the autocomplete search index
      // for username or firstName or lastName, and then excluding the results which have
      // blocked the requesting user or the requesting user has blocked and limit the result to 8
      this.userRepository
        .getUserAggregation([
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
            $limit: 20,
          },
        ])
        .then((users: UserEntity[]) => {
          return resolve(
            users.map((user: UserEntity) => UserMapper.userEntityToRestrictedResponseDto(user)),
          );
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public getAllUsers(requestingUserId: string): Promise<UserResponseRestrictedDto[]> {
    return new Promise((resolve, reject) => {
      // aggregation pipeline to search for users using the autocomplete search index
      // for username or firstName or lastName, and then excluding the results which have
      // blocked the requesting user or the requesting user has blocked and limit the result to 8
      this.userRepository
        .getUserAggregation([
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
          {
            $limit: 50,
          },
        ])
        .then((users: UserEntity[]) => {
          return resolve(
            users.map((user: UserEntity) => UserMapper.userEntityToRestrictedResponseDto(user)),
          );
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public followUser(
    requestingUserId: string,
    userId: string,
  ): Promise<UserRelationshipEntity | null> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUserRelationship({
          $or: [
            {
              primaryUserId: requestingUserId,
              secondaryUserId: userId,
            },
            {
              primaryUserId: userId,
              secondaryUserId: requestingUserId,
            },
          ],
        })
        .then((user: UserRelationshipEntity[]) => {
          // check that no user is blocked
          user.forEach((userRelationship: UserRelationshipEntity) => {
            if (userRelationship.blocked) return reject(new Error('Blocked relationship exists'));

            if (userRelationship.primaryUserId && userRelationship.following) {
              this.userRepository
                .deleteUserRelationships({
                  primaryUserId: requestingUserId,
                  secondaryUserId: userId,
                })
                .then(() => {
                  return resolve(null);
                })
                .catch((err: MongooseError) => {
                  Logger.error(
                    createLog(
                      ErrorCode.MONGOOSE_ERROR,
                      `Failed to delete user relationship with requestingUserId: ${requestingUserId} and userId: ${userId}`,
                      err,
                    ),
                  );
                  return reject(err);
                });
            }
          });

          // follow user
          this.userRepository
            .updateUserRelationship(
              { primaryUserId: requestingUserId, secondaryUserId: userId },
              { following: true },
            )
            .then((userRelationship: UserRelationshipEntity) => {
              return resolve(userRelationship);
            })
            .catch((err: MongooseError) => {
              Logger.error(
                createLog(
                  ErrorCode.MONGOOSE_ERROR,
                  `User ${requestingUserId} failed to follow user ${userId}`,
                  err,
                ),
              );
              return reject(err);
            });
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Failed to retrieve user relationship to follow user ${userId}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public blockUser(
    requestingUserId: string,
    userId: string,
  ): Promise<UserRelationshipEntity | null> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUserRelationship({ primaryUserId: requestingUserId, secondaryUserId: userId })
        .then((userRelationship: UserRelationshipEntity[]) => {
          if (userRelationship.length === 0) {
            // requesting user wasn't previously following the user
            Promise.allSettled([
              this.userRepository.updateUserRelationship(
                { primaryUserId: requestingUserId, secondaryUserId: userId },
                {
                  following: false,
                  blocked: true,
                },
              ),
              this.userRepository.deleteUserRelationships({
                primaryUserId: userId,
                secondaryUserId: requestingUserId,
              }),
            ]).then(
              (
                results: [
                  PromiseSettledResult<UserRelationshipEntity>,
                  PromiseSettledResult<number>,
                ],
              ) => {
                if (results[0].status === 'rejected') {
                  return reject(new Error('Failed to block user'));
                }
                if (results[1].status === 'rejected') {
                  Logger.error(
                    createLog(
                      ErrorCode.MONGOOSE_ERROR,
                      'Failed to delete user relationship between userId and requestingUserId when creating a blocked relationship',
                      results[1].reason,
                    ),
                  );
                }
                return resolve(results[0].value);
              },
            );
          }

          // requesting user was previously following the user, delete the relationship
          this.userRepository
            .deleteUserRelationships({
              $or: [
                {
                  primaryUserId: requestingUserId,
                  secondaryUserId: userId,
                },
                {
                  primaryUserId: userId,
                  secondaryUserId: requestingUserId,
                },
              ],
            })
            .then(() => {
              return resolve(null);
            })
            .catch((err: MongooseError) => {
              Logger.error(
                createLog(
                  ErrorCode.MONGOOSE_ERROR,
                  `Failed to delete user both relationship while unblocking ${userId}`,
                  err,
                ),
              );
              return reject(err);
            });
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Failed to retrieve user relationship to block user ${userId}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public reportUser(requestingUserId: string, userId: string): Promise<ReportedUserEntity> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .reportUser(requestingUserId, userId)
        .then((reportedUserEntity: ReportedUserEntity) => {
          return resolve(reportedUserEntity);
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `User ${requestingUserId} failed to report user ${userId}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public deleteUser(userId: string, password: string): Promise<UserResponseFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ _id: userId })
        .then((user: UserEntity) => {
          bcrypt.compare(password, user.password).then((passwordValidated: boolean) => {
            if (!passwordValidated) {
              Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, String(user.id), null));
              return reject(new Error(ErrorCode.INVALID_PASSWORD));
            }
            this.userRepository
              .deleteUser(userId)
              .then((deletedUser: UserEntity) => {
                return resolve(UserMapper.userEntityToFullResponseDto(deletedUser));
              })
              .catch((err: MongooseError) => {
                Logger.error(
                  createLog(ErrorCode.MONGOOSE_ERROR, `Failed to delete user ${userId}`, err),
                );
                return reject(err);
              });
          });
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Failed to get user ${userId}`, err));
          return reject(err);
        });
    });
  }
}
