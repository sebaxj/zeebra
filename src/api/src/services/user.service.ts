import { MongooseError, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import AWS from 'aws-sdk';
import { AWS_S3_BUCKET, ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import CloudfrontService from './cloudfront.service';
import UserRepository from '../repository/user.repository';
import UserMapper from '../mappers/user.mapper';
import { Service } from 'typedi';
import {
  CreateNewUserDto,
  IUserRelationship,
  UpdateUserRequestDto,
  UserRelationshipDto,
  UserFullDto,
  UserRestrictedDto,
  UserDto,
  ReportedUserDto,
} from '../types/user.types';
import { UserEntity } from '../models/user.model';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
  VerificationResponseDto,
} from '../types/verificationCode.types';
import { UserRelationshipEntity } from '../models/userRelationship.model';
import { ReportedUserEntity } from '../models/reportedUser.model';
import S3Service from './s3.service';
import { VerificationCodeEntity } from '../models/verificationCode.model';
import VerificationMapper from '../mappers/verification.mapper';

@Service()
export default class UserService {
  constructor(
    private readonly cloudfrontService: CloudfrontService,
    private readonly userRepository: UserRepository,
    private readonly s3Service: S3Service,
  ) {}

  public async getUserById(requestingUserId: string, _id: string): Promise<typeof UserDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUserAggregation([
          {
            $match: {
              _id: {
                $eq: new Types.ObjectId(_id),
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
              ? UserMapper.userEntityToFullDto(userEntity.pop()!)
              : UserMapper.userEntityToRestrictedDto(userEntity.pop()!),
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

  public async findPhoneNumber(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<boolean> {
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

  public async createVerificationCode(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .createVerificationCode(createVerificationCodeDto)
        .then((verificationCodeEntity: VerificationCodeEntity) => {
          return resolve(verificationCodeEntity);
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

  public async verifyCode(
    createVerificationCodeDto: CheckVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .findAndUpdateVerificationCode(createVerificationCodeDto, { verified: true })
        .then((verificationCodeEntity: VerificationCodeEntity) => {
          return resolve(VerificationMapper.verificationCodeEntityToDto(verificationCodeEntity));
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

  public async creatUser(createNewUserDto: CreateNewUserDto): Promise<UserFullDto> {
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
              return resolve(UserMapper.userEntityToFullDto(createdUser));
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

  public async loginUser(username: string, password: string): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ username })
        .then((user: UserEntity) => {
          // compare the password
          bcrypt
            .compare(password, user.password)
            .then((passwordValidated: boolean) => {
              if (!passwordValidated) {
                Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, String(user._id), null));
                return reject(new Error(ErrorCode.INVALID_PASSWORD));
              }
              return resolve(UserMapper.userEntityToFullDto(user));
            })
            .catch((err: Error) => {
              Logger.error(createLog(ErrorCode.BCRYPT_ERROR, String(user._id), err));
              return reject(err);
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

  public async updateProfilePicture(userId: string, fileKey: string): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      // update user profile picture
      this.userRepository
        .updateUser({ _id: userId }, { profilePicture: fileKey }, false)
        .then(async (oldUserEntity: UserEntity) => {
          // if profile picture is default, don't delete it
          if (oldUserEntity.profilePicture === 'default') {
            const newUserEntity = oldUserEntity;
            newUserEntity.profilePicture = fileKey;
            return resolve(UserMapper.userEntityToFullDto(newUserEntity));
          }

          const profilePictureKeys: string[] = [
            `profile-pictures/${oldUserEntity.profilePicture}-50`,
            `profile-pictures/${oldUserEntity.profilePicture}-250`,
            `profile-pictures/${oldUserEntity.profilePicture}-500`,
            `profile-pictures/${oldUserEntity.profilePicture}-1000`,
          ];

          // delete profile picture from S3
          const s3Response: Promise<(string | undefined)[]> = this.s3Service.deleteFromS3({
            Bucket: AWS_S3_BUCKET,
            Delete: {
              Objects: profilePictureKeys.map((key: string) => ({ Key: key })),
            },
          });

          // invalidate profile picture
          const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
            this.cloudfrontService.invalidateFiles(
              process.env.AWS_CLOUDFRONT_DIST_ID!,
              profilePictureKeys.map((key: string) => `/${key}`),
            );

          await Promise.allSettled([s3Response, cloudFrontResponse]).then(
            (
              results: [
                PromiseSettledResult<(string | undefined)[]>,
                PromiseSettledResult<void | AWS.CloudFront.CreateInvalidationResult>,
              ],
            ) => {
              if (results[0].status === 'rejected') {
                Logger.error(
                  createLog(
                    'Error occured while deleting profile pictures in S3.',
                    `UserID: ${userId}, Profile Picture: ${oldUserEntity.profilePicture}.`,
                    results[0].reason,
                  ),
                );
              }
              if (results[1].status === 'rejected') {
                Logger.error(
                  createLog(
                    'Error occured while invalidating profile pictures in CloudFront.',
                    `UserID: ${userId}, Profile Picture: ${oldUserEntity.profilePicture}.`,
                    results[1].reason,
                  ),
                );
              }
              // old profile picture deleted successfully
              const newUserEntity = oldUserEntity;
              newUserEntity.profilePicture = fileKey;
              return resolve(UserMapper.userEntityToFullDto(newUserEntity));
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

  public async updateUser(userId: string, updates: UpdateUserRequestDto): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .updateUser({ _id: userId }, updates, true)
        .then((userEntity: UserEntity) => {
          return resolve(UserMapper.userEntityToFullDto(userEntity));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.UNABLE_TO_UPDATE_USER, `UserID ${userId}.`, err));
          return reject(err);
        });
    });
  }

  public async searchUsers(
    requestingUserId: string,
    queryString: string,
  ): Promise<UserRestrictedDto[]> {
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
            users.map((user: UserEntity) => UserMapper.userEntityToRestrictedDto(user)),
          );
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async getAllUsers(requestingUserId: string): Promise<UserRestrictedDto[]> {
    return new Promise((resolve, reject) => {
      // aggregation pipeline to search for users using the autocomplete search index
      // for username or firstName or lastName, and then excluding the results which have
      // blocked the requesting user or the requesting user has blocked and limit the result to 8
      this.userRepository
        .getUserAggregation([
          {
            $match: {
              _id: {
                $ne: new Types.ObjectId(requestingUserId),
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
            users.map((user: UserEntity) => UserMapper.userEntityToRestrictedDto(user)),
          );
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async followUser(
    requestingUserId: string,
    userId: string,
    populateFields: string[],
  ): Promise<UserRelationshipDto | null> {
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
        .then((userRelationships: UserRelationshipEntity[]) => {
          // check that no user is blocked
          for (const userRelationship of userRelationships) {
            if (userRelationship.blocked) throw new Error('Blocked relationship exists');
          }

          if (
            userRelationships.find(
              (userRelationship: UserRelationshipEntity) =>
                userRelationship.primaryUserId.toString() === requestingUserId &&
                userRelationship.following,
            )
          ) {
            // following relationship already exists, delete it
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
          } else {
            // follow user
            this.userRepository
              .updateUserRelationship(
                { primaryUserId: requestingUserId, secondaryUserId: userId },
                { following: true },
                populateFields,
              )
              .then((userRelationship: IUserRelationship) => {
                return resolve(UserMapper.userRelationshipEntityToDto(userRelationship));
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
          }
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

  public async blockUser(
    requestingUserId: string,
    userId: string,
    populateFields: string[],
  ): Promise<UserRelationshipDto | null> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUserRelationship({
          primaryUserId: requestingUserId,
          secondaryUserId: userId,
          blocked: true,
        })
        .then(async (userRelationship: UserRelationshipEntity[]) => {
          if (userRelationship.length === 0) {
            // need to create a new blocked relationship
            await Promise.allSettled([
              this.userRepository.updateUserRelationship(
                { primaryUserId: requestingUserId, secondaryUserId: userId },
                {
                  following: false,
                  blocked: true,
                },
                populateFields,
              ),
              this.userRepository.deleteUserRelationships({
                primaryUserId: userId,
                secondaryUserId: requestingUserId,
              }),
            ]).then(
              (
                results: [PromiseSettledResult<IUserRelationship>, PromiseSettledResult<number>],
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
                return resolve(UserMapper.userRelationshipEntityToDto(results[0].value));
              },
            );
          } else {
            // requesting user previously blocked the user, delete the relationship
            this.userRepository
              .deleteUserRelationships({
                primaryUserId: requestingUserId,
                secondaryUserId: userId,
                blocked: true,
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
          }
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

  public async reportUser(requestingUserId: string, userId: string): Promise<ReportedUserDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .reportUser(requestingUserId, userId)
        .then((reportedUserEntity: ReportedUserEntity) => {
          return resolve(UserMapper.reportedUserEntityToDto(reportedUserEntity));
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

  public async deleteUser(userId: string, password: string): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser({ _id: userId })
        .then((user: UserEntity) => {
          bcrypt
            .compare(password, user.password)
            .then((passwordValidated: boolean) => {
              if (!passwordValidated) {
                Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, user._id, null));
                return reject(new Error(ErrorCode.INVALID_PASSWORD));
              }
              this.userRepository
                .deleteUser(userId)
                .then((deletedUser: UserEntity) => {
                  return resolve(UserMapper.userEntityToFullDto(deletedUser));
                })
                .catch((err: MongooseError) => {
                  Logger.error(
                    createLog(ErrorCode.MONGOOSE_ERROR, `Failed to delete user ${userId}`, err),
                  );
                  return reject(err);
                });
            })
            .catch((err: Error) => {
              Logger.error(
                createLog(
                  ErrorCode.BCRYPT_ERROR,
                  `Failed to compare password for user ${userId}`,
                  err,
                ),
              );
              return reject(err);
            });
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Failed to get user ${userId}`, err));
          return reject(err);
        });
    });
  }
}
