/**
 * Service for interacting with the user API
 */

import { HydratedDocument, MongooseError } from 'mongoose';
import { IUser, User } from '../models/user.model';
import { AWS_REGION, AWS_S3_BUCKET, ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import * as bcrypt from 'bcrypt';
import { UserMapper } from '../mappers/user.mapper';
import AWS from 'aws-sdk';

export class UserService {
  userMapper: UserMapper;
  s3: AWS.S3;

  constructor() {
    this.userMapper = new UserMapper();
    this.s3 = new AWS.S3({
      region: AWS_REGION,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
    });
  }

  /**
   * Private method to find a user by id and update
   * @param {object} userIdentifiers - the identity of the user
   * @param {object} update - the update to be made
   * @returns {Promise<UserResponseDomain>} - the updated user
   */
  private updateUserAndReturn(
    userIdentifiers: { _id?: string; username?: string },
    updates: object,
    returnNew: boolean,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      User.findOneAndUpdate(userIdentifiers, { $set: updates }, { runValidators: true, new: returnNew })
        .lean()
        .exec()
        .then((updatedUser: IUser | null) => {
          if (updatedUser === null) {
            Logger.error(createLog(ErrorCode.USER_NOT_FOUND, `Username ${userIdentifiers.username}.`, null));
            reject(ErrorCode.USER_NOT_FOUND);
          }
          resolve(this.userMapper.userEntityToDomain(updatedUser as IUser));
        })
        .catch((err: MongooseError) => {
          // error updating user
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userIdentifiers.toString(), err.message));
          reject(err);
        });
    });
  }

  /**
   * Private method to find a user by id or username
   * @param {object} userIdentifiers - the identity of the user
   * @returns {Promise<UserResponseDomain>} - the updated user
   */
  private getUser(userIdentifiers: { _id?: string; username?: string }): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      User.findOne(userIdentifiers)
        .lean()
        .exec()
        .then((user: IUser | null) => {
          if (user === null) {
            Logger.error(createLog(ErrorCode.USER_NOT_FOUND, userIdentifiers.toString(), 'User not found'));
            reject(ErrorCode.USER_NOT_FOUND);
          }
          resolve(this.userMapper.userEntityToDomain(user as IUser));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userIdentifiers.toString(), err.message));
          reject(err);
        });
    });
  }

  /**
   * Function to create a new user
   * @param {CreateNewUserDomain} newUserDomain - the domain for a user API request
   * @returns {Promise<UserEntity>} - the created user
   */
  createNewUser(createNewUserDomain: UserTypes.CreateNewUserDomain): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // create new user object
      const newUser: HydratedDocument<IUser> = new User({
        username: createNewUserDomain.username,
        password: createNewUserDomain.password,
        email: createNewUserDomain.email,
        firstName: createNewUserDomain.firstName,
        lastName: createNewUserDomain.lastName,
        private: createNewUserDomain.private,
      });

      // save new user document to User collection
      newUser
        .save()
        .then((savedUser: IUser) => {
          // map the saved user back to the domain
          resolve(this.userMapper.userEntityToDomain(savedUser));
        })
        .catch((err: MongooseError) => {
          // error saving the user
          Logger.error(createLog(ErrorCode.UNABLE_TO_CREATE_USER, `Username: ${newUser.username}.`, err));
          reject(err);
        });
    });
  }

  /**
   * Function to confirm a new user
   * @param {UserRequestDomain} userRequestDomain - the domain for a user API request
   * @returns {Promise<UserResponseDomain>} - the confirmed user
   */
  confirmNewUserEmail(userDomain: UserTypes.UserRequestDomain): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // toggle "cofirmed" field to true
      this.updateUserAndReturn({ _id: userDomain._id as string }, { confirmed: true }, true)
        .then((updatedUserDomain: UserTypes.UserResponseDomain) => {
          resolve(updatedUserDomain);
        })
        .catch((err: MongooseError | string) => {
          // error updating user
          Logger.error(createLog(ErrorCode.UNABLE_TO_UPDATE_USER, `User ID: ${userDomain._id}.`, err));
          reject(err);
        });
    });
  }

  /**
   * Function to login a user
   * @param {UserRequestDomain} userDomain - the domain for a user API request
   * @returns {Promise<UserResponseDomain>}
   */
  loginUser(userRequestDomain: UserTypes.UserRequestDomain): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      this.getUser({ username: userRequestDomain.username as string })
        .then((user: UserTypes.UserResponseDomain) => {
          // compare the password
          bcrypt
            .compare(userRequestDomain.password as string, user.password as string)
            .then((passwordValidated: boolean) => {
              if (passwordValidated === false) {
                Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, user._id, null));
                reject(ErrorCode.INVALID_PASSWORD);
              }
              resolve(user);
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
          reject(err);
        });
    });
  }

  /**
   * Function to change a user's profile picture
   * @param {UserRequestDomain} userDomain - the domain for a user API request
   * @param {string} fileKey - the key of the file in S3
   * @returns {Promise<UserResponseDomain>}
   */
  updateProfilePicture(
    userRequestDomain: UserTypes.UserRequestDomain,
    fileKey: string,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // update user profile picture
      this.updateUserAndReturn({ _id: userRequestDomain._id as string }, { profilePicture: fileKey }, false)
        .then((oldUserDomain: UserTypes.UserResponseDomain) => {
          // delete old profile picture
          if (oldUserDomain.profilePicture === 'default') {
            resolve(oldUserDomain);
          }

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

          this.s3
            .deleteObjects(params)
            .promise()
            .catch((S3err: unknown) => {
              // error deleting the profile picture in S3
              Logger.error(createLog(ErrorCode.AWS_ERROR, `Profile Picture: ${oldUserDomain.profilePicture}.`, S3err));
              reject(S3err);
            });

          // old profile picture deleted successfully
          oldUserDomain.profilePicture = fileKey;
          resolve(oldUserDomain);
        })
        .catch((err: MongooseError | string) => {
          // error retirieving user from the database or doesn't exist
          Logger.error(createLog(ErrorCode.UNABLE_TO_UPDATE_USER, `User ID ${userRequestDomain._id}.`, err));
          reject(err);
        });
    });
  }

  /**
   * Function to update a user
   * @param {UserRequestDomain} userDomain - the domain for a user API request
   * @param {} updates - the updates to be made to the user
   * @returns {Promise<UserResponseDomain>}
   */
  updateUser(userDomain: UserTypes.UserRequestDomain, updates: object): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // update user and return the result
      this.updateUserAndReturn(
        { _id: userDomain._id as string, username: userDomain.username as string },
        updates,
        true,
      )
        .then((updatedUserDomain: UserTypes.UserResponseDomain) => {
          resolve(updatedUserDomain);
        })
        .catch((err: MongooseError) => {
          // error updating the user
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${userDomain._id}.`, err));
          reject(err);
        });
    });
  }

  /**
   * Function to update a user password
   * @param {UserRequestDto} userRequestDomain
   * @param {string} newPassword
   * @returns {Promise<UserResponseDomain>}
   */
  updateUserPassword(
    userRequestDomain: UserTypes.UserRequestDto,
    newPassword: string,
  ): Promise<UserTypes.UserResponseDomain> {
    return new Promise((resolve, reject) => {
      // get old password
      this.getUser({ _id: userRequestDomain._id as string, username: userRequestDomain.username as string })
        .then((userResponseDomain: UserTypes.UserResponseDomain) => {
          // check if the password is validated
          bcrypt
            .compare(userRequestDomain.password as string, userResponseDomain.password as string)
            .then((passwordValidated: boolean) => {
              if (passwordValidated === false) {
                // incorrect old password
                Logger.warn(createLog(ErrorCode.INVALID_PASSWORD, userRequestDomain._id as string, null));
                reject(ErrorCode.INVALID_PASSWORD);
              }

              if (userRequestDomain.password === newPassword) {
                // new password cannot be the same as the old password
                Logger.warn(createLog(ErrorCode.DUPLICATE_PASSWORD, userRequestDomain._id as string, null));
                reject(ErrorCode.DUPLICATE_PASSWORD);
              }

              // update the password
              this.updateUserAndReturn(
                { _id: userRequestDomain._id as string, username: userRequestDomain.username as string },
                { password: newPassword },
                true,
              ).then((updatedUserDomain: UserTypes.UserResponseDomain) => {
                resolve(updatedUserDomain);
              });
            });
        })
        .catch((err: MongooseError | string) => {
          Logger.error(createLog(ErrorCode.INTERNAL_ERROR, `User ID: ${userRequestDomain._id}`, err));
          reject(err);
        });
    });
  }
}
