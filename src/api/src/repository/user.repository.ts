import { DeleteResult } from 'mongodb';
import { FilterQuery, HydratedDocument, MongooseError, UpdateQuery } from 'mongoose';
import { Service } from 'typedi';
import ReportedUsers, { ReportedUserEntity } from '../models/reportedUser.model';
import Users, { UserEntity } from '../models/user.model';
import UserRelationships, { UserRelationshipEntity } from '../models/userRelationship.model';
import VerificationCodes, { VerificationCodeEntity } from '../models/verificationCode.model';
import { CreateNewUserDto, UserQuery } from '../types/user.types';
import { CreateVerificationCodeDto } from '../types/verificationCode.types';

@Service()
export default class UserRepository {
  public async getUser(query: UserQuery): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      Users.findOne(query)
        .then((user: UserEntity | null) => {
          if (user === null) {
            return reject(new Error('User not found'));
          }
          return resolve(user);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async getUserAggregation(aggregate: FilterQuery<UserEntity>): Promise<UserEntity[]> {
    return new Promise((resolve, reject) => {
      Users.find(aggregate)
        .lean()
        .exec()
        .then((users: UserEntity[]) => {
          return resolve(users);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async createVerificationCode(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      const code: string = Math.floor(100000 + Math.random() * 900000).toString();
      VerificationCodes.findOneAndUpdate(
        createVerificationCodeDto,
        { ...createVerificationCodeDto, code },
        { upsert: true, runValidators: true, new: true },
      )
        .then((verificationCodeEntity: VerificationCodeEntity) => {
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async findVerificationCode(
    verificationCodeQuery: FilterQuery<VerificationCodeEntity>,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      VerificationCodes.findOne(verificationCodeQuery)
        .lean()
        .exec()
        .then((verificationCodeEntity: VerificationCodeEntity | null) => {
          if (verificationCodeEntity === null)
            return reject(
              new Error(
                `Verification code not found for +${verificationCodeQuery.phoneCountryCode} ${verificationCodeQuery.phoneNumber}`,
              ),
            );
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async findAndUpdateVerificationCode(
    codeVerificationRequestDto: FilterQuery<VerificationCodeEntity>,
    updates: Partial<VerificationCodeEntity>,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      VerificationCodes.findOneAndUpdate(codeVerificationRequestDto, updates, {
        upsert: false,
        runValidators: true,
      })
        .lean()
        .exec()
        .then((verificationCodeEntity: VerificationCodeEntity | null) => {
          if (verificationCodeEntity === null)
            return reject(new Error('Verification code does not match this phone number'));
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async createUser(createNewUserDomain: CreateNewUserDto): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      const newUser: HydratedDocument<UserEntity> = new Users(createNewUserDomain);

      newUser
        .save()
        .then((savedUser: UserEntity) => {
          return resolve(savedUser);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async updateUser(
    query: UserQuery,
    updates: UpdateQuery<UserEntity>,
    returnNew: boolean = true,
  ): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      Users.findOneAndUpdate(query, updates, { upsert: false, runValidators: true, new: returnNew })
        .then((updatedUser: UserEntity | null) => {
          if (updatedUser === null) return reject(new Error('User not found'));
          return resolve(updatedUser);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async getUserRelationship(
    query: FilterQuery<UserRelationshipEntity>,
  ): Promise<UserRelationshipEntity[]> {
    return new Promise((resolve, reject) => {
      UserRelationships.find(query)
        .limit(2)
        .lean()
        .exec()
        .then((userRelationship: UserRelationshipEntity[]) => {
          return resolve(userRelationship);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async updateUserRelationship(
    query: FilterQuery<UserRelationshipEntity>,
    updates: Partial<Omit<UserRelationshipEntity, 'id'>>,
  ): Promise<UserRelationshipEntity> {
    return new Promise((resolve, reject) => {
      UserRelationships.findOneAndUpdate(query, updates, {
        new: true,
        upsert: true,
        runValidators: true,
      })
        .lean()
        .exec()
        .then((userRelationship: UserRelationshipEntity) => {
          return resolve(userRelationship);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async deleteUserRelationships(
    query: FilterQuery<UserRelationshipEntity>,
  ): Promise<number> {
    return new Promise((resolve, reject) => {
      UserRelationships.deleteMany(query)
        .lean()
        .exec()
        .then((userRelationship: DeleteResult) => {
          if (!userRelationship.acknowledged)
            return reject(new Error('Error deleting user relationship'));
          resolve(userRelationship.deletedCount);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async reportUser(requestingUserId: string, userId: string): Promise<ReportedUserEntity> {
    return new Promise((resolve, reject) => {
      const reportedUser: HydratedDocument<ReportedUserEntity> = new ReportedUsers({
        userId,
        reportedByUserId: requestingUserId,
      });

      reportedUser
        .save()
        .then((reportedUserEntity: ReportedUserEntity) => {
          return resolve(reportedUserEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async deleteUser(id: string): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      Users.findOneAndDelete({ id })
        .lean()
        .exec()
        .then((user: UserEntity | null) => {
          if (user === null) return reject(new Error('User not found'));
          return resolve(user);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }
}
