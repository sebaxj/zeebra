/**
 * Service for interacting with the user API
 */

import { HydratedDocument, MongooseError } from 'mongoose';
import { IUser, User } from '../models/user.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export class UserService {
  /**
   * Function to create a new user
   * @param {UserDto} userDto - the DTO for a user API request
   * @returns {Promise<IUser>} - the created user
   */
  async createNewUser(req: any): Promise<IUser> {
    return new Promise((resolve, reject) => {
      // create new user object
      const newUser: HydratedDocument<IUser> = new User({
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
          resolve(savedUser);
        })
        .catch((err: MongooseError) => {
          // error saving the user
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${newUser.username}.`, err));
          reject(err);
        });
    });
  }

  /**
   * Function to confirm a new user
   * @returns {Promise<IUser>} - the confirmed user
   */
  confirmNewUserEmail(req: any): Promise<IUser | null> {
    return new Promise((resolve, reject) => {
      // toggle "cofirmed" field to true
      User.findByIdAndUpdate(req.body.jwt.id, { $set: { confirmed: true } }, { runValidators: true, new: true })
        .then((updatedUser: IUser | null) => {
          resolve(updatedUser);
        })
        .catch((updatedUserErr: MongooseError) => {
          // error updating user
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, updatedUserErr));
          reject(updatedUserErr);
        });
    });
  }

  /**
   * Function to login a user
   * @param { username: string; password: string; jwt: string } req
   * @returns {Promise<IUser | null>}
   */
  loginUser(req: any): Promise<IUser | null> {
    return new Promise((resolve, reject) => {
      User.findOne({ username: req.body.username })
        .exec()
        .then((currentUser: IUser | null) => {
          resolve(currentUser);
        })
        .catch((currentUserErr: MongooseError) => {
          // error finding user
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.body.username}`, currentUserErr));
          reject(currentUserErr);
        });
    });
  }

  /**
   * Function to login a user
   * @param { username: string; password: string; jwt: string } req
   * @returns {Promise<IUser | null>}
   */
  updateProfilePicture(req: any): Promise<IUser | null> {
    return new Promise((resolve, reject) => {
      // update user profile picture
      User.findOneAndUpdate(
        { _id: req.body.jwt.id },
        { $set: { profilePicture: req.file.location } },
        { runValidators: true, new: false },
      )
        .exec()
        .then((oldUser: IUser | null) => {
          resolve(oldUser);
        })
        .catch((userErr: MongooseError) => {
          // error retirieving user from the databse
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID ${req.body.jwt.id}.`, userErr));
          reject(userErr);
        });
    });
  }

  /**
   * Function to update a user
   * @param { username: string; password: string; jwt: string } req
   * @returns {Promise<IUser | null>}
   */
}
