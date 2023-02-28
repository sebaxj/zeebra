import { HydratedDocument, MongooseError } from 'mongoose';
import { MongoError } from 'mongodb';
import { UserMapper } from '../mappers/user.mapper';
import { IReportedUser, ReportedUser } from '../models/reportedUser.model';
import { UnverifiedUser } from '../models/unverfiedUser.model';
import { IUser, User } from '../models/user.model';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { IVerificationCode, VerificationCode } from '../models/verificationCode.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export default class UserRepository {
  userMapper: UserMapper;

  constructor(userMapper: UserMapper) {
    this.userMapper = userMapper;
  }

  /**
   * Create a new unconfirmed user
   * @param {CreateNewUserDomain} createNewUserDomain - the user to be created
   * @returns {Promise<UserResponseDomain>} promise which resolves to the user object if successful
   */
  public createUnconfirmedUser(
    createNewUserDomain: UserTypes.CreateNewUserDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // create new user object
      const newUser: HydratedDocument<IUser> = new UnverifiedUser(createNewUserDomain);

      // save new user document to User collection
      newUser
        .save()
        .then((savedUser: IUser) => {
          // map the saved user back to the domain
          return resolve(this.userMapper.userEntityToDomain(savedUser));
        })
        .catch((err: MongooseError) => {
          // error saving the user
          Logger.error(
            createLog(
              ErrorCode.UNABLE_TO_CREATE_USER,
              `Username: ${newUser.username}.`,
              err.message,
            ),
          );
          return reject(err.message);
        });
    });
  }

  /**
   * Create a new confirmed user
   * @param {CreateNewUserDomain} createNewUserDomain - the user to be created
   * @returns {Promise<UserResponseDomain>} promise which resolves to the user object if successful
   */
  public createConfirmedUser(
    createNewUserDomain: UserTypes.CreateNewUserDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // create new user object
      const newUser: HydratedDocument<IUser> = new User(createNewUserDomain);

      // save new user document to User collection
      newUser
        .save()
        .then((savedUser: IUser) => {
          // map the saved user back to the domain
          return resolve(this.userMapper.userEntityToDomain(savedUser));
        })
        .catch((err: MongooseError) => {
          // error saving the user
          Logger.error(
            createLog(
              ErrorCode.UNABLE_TO_CREATE_USER,
              `Username: ${newUser.username}.`,
              err.message,
            ),
          );
          return reject(err.message);
        });
    });
  }

  /**
   * Delete unconfirmed user and create new confirmed user
   * @param {string} userId
   * @returns {Promise<UserResponseDomain>} confirtmed user object
   */
  public confirmUser(userId: string): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // get the user from the database
      UnverifiedUser.findByIdAndDelete(userId)
        .then((user: IUser | null) => {
          if (user === null) {
            Logger.error(
              createLog(ErrorCode.USER_NOT_FOUND, `User ID: ${userId}.`, 'User not found'),
            );
            return reject(new Error('User not found'));
          }

          // create confirmed user
          this.createConfirmedUser({
            username: user?.username as string,
            password: user?.password as string,
            firstName: user?.firstName as string,
            lastName: user?.lastName as string,
            phoneCountryCode: user?.phoneCountryCode as string,
            phoneNumber: user?.phoneNumber as string,
          }).then((createdUser: UserTypes.UserResponseDomain) => {
            return resolve(createdUser);
          });
        })
        .catch((err: MongooseError) => {
          return reject(err.message);
        });
    });
  }

  /**
   * Find a user by _id, username, or email
   * @param {object} userIdentifiers - the identity of the user
   * @returns {Promise<UserResponseDomain>} - the user document
   */
  public getUser(userIdentifiers: {
    _id?: string;
    username?: string;
    email?: string;
  }): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      User.findOne(userIdentifiers)
        .lean()
        .exec()
        .then((user: IUser | null) => {
          if (user === null) {
            return reject(ErrorCode.USER_NOT_FOUND);
          }
          return resolve(this.userMapper.userEntityToDomain(user as IUser));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, userIdentifiers.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Get many users by a user query object
   * @param {object[]} userQuery - the database query
   * @returns {Promise<UserResponseDomain[]>} - the user domains
   */
  public async getManyUsers(userQuery: object[] | object): Promise<UserTypes.UserResponseDomain[]> {
    if (typeof userQuery === 'object' && !Array.isArray(userQuery)) {
      // userQuery is an object for Mongoose driver
      return new Promise((resolve, reject) => {
        User.find(userQuery)
          .limit(5)
          .lean()
          .exec()
          .then((users: IUser[]) => {
            if (users.length === 0) {
              Logger.error(
                createLog(ErrorCode.USER_NOT_FOUND, userQuery.toString(), 'User not found'),
              );
              return reject(ErrorCode.USER_NOT_FOUND);
            }
            return resolve(users.map((user: IUser) => this.userMapper.userEntityToDomain(user)));
          })
          .catch((err: MongooseError) => {
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userQuery.toString(), err.message));
            return reject(err);
          });
      });
    }
    try {
      const MongoService = require('../services/mongo.service');
      const users: IUser[] = await MongoService.Users.aggregate(userQuery).toArray();
      return users.map((user: IUser) => this.userMapper.userEntityToDomain(user));
    } catch (err: unknown) {
      Logger.error(
        createLog(
          (err as MongoError).name,
          (err as MongoError).stack as string,
          (err as MongoError).message,
        ),
      );
      throw new Error((err as MongoError).message);
    }
  }

  /**
   * Find a user by id and update
   * @param {object} userIdentifiers - the identity of the user
   * @param {object} update - the update to be made
   * @returns {Promise<UserResponseDomain>} - the updated user
   */
  public updateUser(
    userIdentifiers: { _id?: string; username?: string },
    updates: object,
    returnNew: boolean,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      User.findOneAndUpdate(
        userIdentifiers,
        { $set: updates },
        { upsert: true, runValidators: true, new: returnNew },
      )
        .lean()
        .exec()
        .then((updatedUser: IUser | null) => {
          if (updatedUser === null) {
            Logger.error(
              createLog(ErrorCode.USER_NOT_FOUND, `Username ${userIdentifiers.username}.`, null),
            );
            return reject(ErrorCode.USER_NOT_FOUND);
          }
          return resolve(this.userMapper.userEntityToDomain(updatedUser as IUser));
        })
        .catch((err: MongooseError) => {
          // error updating user
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, userIdentifiers.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Find multiple user relationships
   * @param {object} userRelationshipQuery - the database query
   * @returns {Promise<UserRelationshipResponseDomain[]>} - the user relationship domains
   */
  public getManyUserRelationships(
    userRelationshipQuery: object,
  ): Promise<UserTypes.UserRelationshipResponseDomain[]> {
    return new Promise((resolve, reject) => {
      UserRelationship.find(userRelationshipQuery)
        .lean()
        .exec()
        .then((relationships: IUserRelationship[]) => {
          return resolve(
            relationships.map((relationship: IUserRelationship) =>
              this.userMapper.userRelationshipEntityToDomain(relationship),
            ),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, userRelationshipQuery.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Get all relationships for a single user
   * @param {string} - userId
   * @returns {Promise<UserRelationshipResponseDomain[]>} - array of user relationships
   */
  public getAllUserRelationshipsForSingleUserFromDatabase(
    userId: string,
  ): Promise<UserTypes.UserRelationshipResponseDomain[]> {
    return new Promise((resolve, reject) => {
      UserRelationship.find({ $or: [{ primaryUserId: userId }, { secondaryUserId: userId }] })
        .lean()
        .exec()
        .then((userRelationships: IUserRelationship[]) => {
          const userRelationshipsResponseDomain: UserTypes.UserRelationshipResponseDomain[] =
            userRelationships.map((userRelationship: IUserRelationship) => {
              return this.userMapper.userRelationshipEntityToDomain(userRelationship);
            });
          return resolve(userRelationshipsResponseDomain);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${userId}`, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Check if any blocked relationship exists between two users
   * @param {string} requesterId - the id of the user making the request
   * @param {string} requestedId - the id of the user being requested
   * @returns {Promise<boolean>} - true if a blocked relationship exists
   */
  public checkBlockedRelationship(requesterId: string, requestedId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      UserRelationship.find({
        $or: [
          { primaryUserId: requesterId, secondaryUserId: requestedId },
          { primaryUserId: requestedId, secondaryUserId: requesterId },
        ],
        blocked: true,
      })
        .lean()
        .exec()
        .then((userRelationships: IUserRelationship[]) => {
          if (userRelationships.length !== 0) {
            Logger.warn(
              createLog(
                ErrorCode.BLOCKED_USER,
                `Requester ID: ${requesterId} Requested ID: ${requestedId}.`,
                'User is blocked.',
              ),
            );
            return resolve(true);
          }
          return resolve(false);
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Requester ID: ${requesterId} Requested ID: ${requestedId}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Update a user relationship and return the new or old document
   * @param {object} relationshipIdentifiers - the identity of the relationship
   * @param {object} update - the update to be made
   * @param {boolean} returnNew - whether to return the new or old document
   * @returns {Promise<UserRelationshipResponseDomain>} - the updated user relationship
   */
  public updateUserRelationship(
    relationshipIdentifiers: {
      primaryUserId: string;
      secondaryUserId: string;
      pending?: boolean;
      following?: boolean;
      blocked?: boolean;
    },
    update: object,
    returnNew: boolean,
  ): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      UserRelationship.findOneAndUpdate(
        relationshipIdentifiers,
        { $set: update },
        { upsert: true, runValidators: true, new: returnNew },
      )
        .lean()
        .exec()
        .then((updatedRelationship: IUserRelationship | null) => {
          if (updatedRelationship === null) {
            Logger.error(
              createLog(
                ErrorCode.USER_NOT_FOUND,
                relationshipIdentifiers.toString(),
                'Relationship not found',
              ),
            );
            return reject(ErrorCode.USER_NOT_FOUND);
          }
          return resolve({
            primaryUserId: updatedRelationship?.primaryUserId.toString() as string,
            secondaryUserId: updatedRelationship?.secondaryUserId.toString() as string,
            following: updatedRelationship?.following as boolean,
            blocked: updatedRelationship?.blocked as boolean,
            pending: updatedRelationship?.pending as boolean,
          });
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, relationshipIdentifiers.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Delete user relationship
   * @param {object} relationshipIdentifiers - the identity of the relationship
   * @returns {Promise<UserRelationshipResponseDomain>} - the updated user relationship
   */
  public deleteUserRelationship(relationshipIdentifiers: {
    primaryUserId: string;
    secondaryUserId: string;
    pending?: boolean;
    following?: boolean;
    blocked?: boolean;
  }): Promise<UserTypes.UserRelationshipResponseDomain> {
    return new Promise((resolve, reject) => {
      UserRelationship.findOneAndDelete(relationshipIdentifiers)
        .lean()
        .exec()
        .then((deletedRelationship: IUserRelationship | null) => {
          if (deletedRelationship === null) {
            Logger.error(
              createLog(
                ErrorCode.USER_NOT_FOUND,
                relationshipIdentifiers.toString(),
                'Relationship not found',
              ),
            );
            return resolve(relationshipIdentifiers as UserTypes.UserRelationshipResponseDomain);
          }
          return resolve(this.userMapper.userRelationshipEntityToDomain(deletedRelationship));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, relationshipIdentifiers.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Delete a user document
   * @param {UserRequestDomain} userRequestDomain - the user to be deleted
   * @returns {Promise<UserResponseDomain>} - the deleted user
   */
  public deleteUser(
    userRequestDomain: UserTypes.UserRequestDomain,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      User.findOneAndDelete({ _id: userRequestDomain._id, username: userRequestDomain.username })
        .lean()
        .exec()
        .then((user: IUser | null) => {
          if (user === null) {
            // error deleting user
            Logger.error(
              createLog(
                ErrorCode.USER_NOT_FOUND,
                `User ID: ${userRequestDomain._id}.`,
                'User not found',
              ),
            );
            return reject(ErrorCode.USER_NOT_FOUND);
          }
          return resolve(this.userMapper.userEntityToDomain(user as IUser));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, userRequestDomain.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Create a new reported user relationship document
   * @param {ReportUserRequestDomain} reportUserRequest - the report user request
   * @returns {Promise<ReportUserResponseDomain>} - the created reported user relationship
   */
  public createReportedUserDocument(
    reportUserRequestDomain: UserTypes.ReportUserRequestDomain,
  ): Promise<UserTypes.ReportUserResponseDomain> {
    return new Promise((resolve, reject) => {
      ReportedUser.findOneAndUpdate(
        {
          userId: reportUserRequestDomain.userId,
          reportedById: reportUserRequestDomain.reportedById,
        },
        { upsert: true, runValidators: true, new: true },
      )
        .then((createdReportedUser: IReportedUser | null) => {
          return resolve(
            this.userMapper.reportedUserDocumentToDomain(createdReportedUser as IReportedUser),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, reportUserRequestDomain.toString(), err.message),
          );
          return reject(err);
        });
    });
  }

  /**
   * Accept all pending user relationships
   * @param {string} secondaryUserId - the secondary user id
   * @returns {Promise<boolean>} promise which resolves to true if everything went okay
   */
  public acceptAllFollowRequests(secondaryUserId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      UserRelationship.updateMany(
        { secondaryUserId: secondaryUserId, following: false, blocked: false, pending: true },
        { pending: false, following: true },
      )
        .exec()
        .then((response) => {
          if (!response.acknowledged) {
            Logger.error(
              createLog(
                ErrorCode.MONGOOSE_ERROR,
                secondaryUserId,
                'Error accepting all follow requests',
              ),
            );
            return reject(new Error("Couldn't accept all follow requests"));
          }
          return resolve(true);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, secondaryUserId, err.message));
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
      if (userIds.length === 0) {
        // search for all followers
        UserRelationship.find({
          secondaryUserId: requestingUserId,
          pending: false,
          following: true,
        })
          .populate('primaryUserId')
          .lean()
          .exec()
          .then((userRelationships: IUserRelationship[]) => {
            return resolve(
              userRelationships.map((relationship: IUserRelationship) =>
                this.userMapper.IUserRelationshipToFollowerRelationshipResponseDomain(relationship),
              ),
            );
          });
        return;
      }
      UserRelationship.find({
        secondaryUserId: requestingUserId,
        primaryUserId: { $in: userIds },
        pending: false,
        following: true,
      })
        .populate('primaryUserId')
        .lean()
        .exec()
        .then((userRelationships: IUserRelationship[]) => {
          return resolve(
            userRelationships.map((relationship: IUserRelationship) =>
              this.userMapper.IUserRelationshipToFollowerRelationshipResponseDomain(relationship),
            ),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Requesting User ID: ${requestingUserId}`,
              err.message,
            ),
          );
          return reject(err);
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
      if (userIds.length === 0) {
        // search for all followers
        UserRelationship.find({ primaryUserId: requestingUserId, pending: false, following: true })
          .populate('secondaryUserId')
          .lean()
          .exec()
          .then((userRelationships: IUserRelationship[]) => {
            return resolve(
              userRelationships.map((relationship: IUserRelationship) =>
                this.userMapper.IUserRelationshipToFollowingRelationshipResponseDomain(
                  relationship,
                ),
              ),
            );
          });
        return;
      }
      UserRelationship.find({
        primaryUserId: requestingUserId,
        secondaryUserId: { $in: userIds },
        pending: false,
        following: true,
      })
        .populate('secondaryUserId')
        .lean()
        .exec()
        .then((userRelationships: IUserRelationship[]) => {
          return resolve(
            userRelationships.map((relationship: IUserRelationship) =>
              this.userMapper.IUserRelationshipToFollowingRelationshipResponseDomain(relationship),
            ),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Requesting User ID: ${requestingUserId}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Create new Verification Token in database
   * @param {string} code - the verification code
   * @param {string} userId - the user ID
   */
  public createVerificationToken(userId: string, code: string): Promise<void> {
    return new Promise((resolve, reject) => {
      VerificationCode.create({ userId, code })
        .then(() => {
          return resolve();
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Could not create verification code for user ID: ${userId}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Check verification token against userId
   * @param {string} code
   * @param {string} userId
   * @returns {Promise<boolean>} returns true if the verification code is valid and owned by userId
   */
  public checkVerificationCode(userId: string, code: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      VerificationCode.findOne({ userId, code })
        .lean()
        .exec()
        .then((verificationToken: IVerificationCode | null) => {
          if (verificationToken === null) return resolve(false);
          return resolve(true);
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Could not find verification code for user ID: ${userId}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }
}
