import { MongooseError, Types } from 'mongoose';
import AWS from 'aws-sdk';
import { Service } from 'typedi';
import { AWS_S3_BUCKET, ErrorCode } from '../utils/constants.js';
import { createLog, Logger } from '../utils/logger.js';
import CloudfrontService from './cloudfront.service.js';
import UserRepository from '../repository/user.repository.js';
import UserMapper from '../mappers/user.mapper.js';
import {
  CreateNewUserDto,
  UpdateUserRequestDto,
  UserFullDto,
  UserRestrictedDto,
  UserDto,
} from '../types/user.types.js';
import { UserEntity } from '../models/user.model.js';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
} from '../types/verificationCode.types.js';
import S3Service from './s3.service.js';
import VerificationService from './verification.service.js';

@Service()
export default class UserService {
  constructor(
    private readonly cloudfrontService: CloudfrontService,
    private readonly userRepository: UserRepository,
    private readonly s3Service: S3Service,
    private readonly verificationService: VerificationService,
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
          if (userEntity.length === 1 && userEntity[0]) {
            return resolve(
              requestingUserId === _id
                ? UserMapper.userEntityToFullDto(userEntity[0])
                : UserMapper.userEntityToRestrictedDto(userEntity[0]),
            );
          }
          return reject(ErrorCode.USER_NOT_FOUND);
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

  public async findByPhoneNumber(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .getUser(createVerificationCodeDto)
        .then((user: UserEntity) => {
          return resolve(user);
        })
        .catch(() => {
          return reject(new Error("User doesn't exist"));
        });
    });
  }

  public async createUser(createNewUserDto: CreateNewUserDto): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      this.verificationService
        .verifyCode({
          phoneNumber: createNewUserDto.phoneNumber,
          phoneCountryCode: createNewUserDto.phoneCountryCode,
          code: createNewUserDto.code,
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
        .catch((err: Error) => {
          return reject(err);
        });
    });
  }

  public async loginUser(verificationResponseDto: CheckVerificationCodeDto): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      this.verificationService
        .verifyCode(verificationResponseDto)
        .then(() => {
          this.findByPhoneNumber(verificationResponseDto)
            .then((user: UserEntity) => {
              return resolve(UserMapper.userEntityToFullDto(user));
            })
            .catch((err: MongooseError) => {
              Logger.error(
                createLog(
                  `${ErrorCode.MONGOOSE_ERROR}`,
                  `VerificationResponseDto: ${JSON.stringify(verificationResponseDto)}`,
                  err,
                ),
              );
              return reject(err);
            });
        })
        .catch((err: Error) => {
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
      // for firstName or lastName, and then excluding the results which have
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

  public async deleteUser(userId: string): Promise<UserFullDto> {
    return new Promise((resolve, reject) => {
      this.userRepository
        .deleteUser({
          _id: userId,
        })
        .then((deletedUser: UserEntity) => {
          return resolve(UserMapper.userEntityToFullDto(deletedUser));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Failed to delete user ${userId}`, err));
          return reject(err);
        });
    });
  }
}
