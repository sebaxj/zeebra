import {
  FilterQuery,
  HydratedDocument,
  LeanDocument,
  MongooseError,
  PipelineStage,
  UpdateQuery,
} from 'mongoose';
import { Service } from 'typedi';
import ReportedUsers, { ReportedUserEntity } from '../models/reportedUser.model';
import Users, { UserEntity } from '../models/user.model';
import UserRelationships, { UserRelationshipEntity } from '../models/userRelationship.model';
import { CreateNewUserDto, IUserRelationship, UserQuery } from '../types/user.types';

@Service()
export default class UserRepository {
  public async getUser(query: UserQuery): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      Users.findOne(query)
        .lean()
        .exec()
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

  public async getUserAggregation(aggregate: PipelineStage[]): Promise<UserEntity[]> {
    return new Promise((resolve, reject) => {
      Users.aggregate(aggregate)
        .exec()
        .then((users: UserEntity[]) => {
          return resolve(users);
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
    updates: UpdateQuery<UserRelationshipEntity>,
  ): Promise<IUserRelationship> {
    return new Promise((resolve, reject) => {
      UserRelationships.findOneAndUpdate(query, updates, {
        new: true,
        upsert: true,
        runValidators: true,
      })
        .populate('primaryUserId')
        .populate('secondaryUserId')
        .lean()
        .exec()
        .then((userRelationship: LeanDocument<UserRelationshipEntity>) => {
          return resolve(userRelationship as IUserRelationship);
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
        .then((userRelationship) => {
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

  public async deleteUser(query: FilterQuery<UserEntity>): Promise<UserEntity> {
    return new Promise((resolve, reject) => {
      Users.findOneAndDelete(query)
        .lean()
        .exec()
        .then((user: UserEntity | null) => {
          if (user === null) return reject(new Error(`User: ${JSON.stringify(query)} not found`));
          return resolve(user);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }
}
