import { MongooseError } from 'mongoose';
import { Token, IToken } from '../models/token.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export default class PasswordResetService {
  /**
   * Public static method to find a user by id and update
   * @param {string} userId - the identity of the user
   * @param {string} token - the token to update
   * @returns {Promise<string>} - the token value
   */
  public static updateTokenAndReturn(userId: string, token: string): Promise<string> {
    return new Promise((resolve, reject) => {
      Token.findOneAndUpdate(
        { userId: userId },
        { $set: { token: token } },
        { runValidators: true, new: true, upsert: true },
      )
        .lean()
        .exec()
        .then((updatedToken: IToken | null) => {
          if (updatedToken === null) {
            Logger.error(createLog(ErrorCode.TOKEN_NOT_FOUND, `userId: ${userId}.`, null));
            return reject(ErrorCode.TOKEN_NOT_FOUND);
          }
          return resolve(updatedToken?.token as string);
        })
        .catch((err: MongooseError) => {
          // error updating token
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Public static method to retrieve a token from the database
   * @param {string} userId - the identity of the user
   * @param {string} token - the id of the token
   * @returns {Promise<boolean>} - if the token is found or not
   */
  public static getToken(userId: string, token: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      Token.findOneAndDelete({ userId: userId, token: token })
        .lean()
        .exec()
        .then((token: IToken | null) => {
          if (token === null) {
            Logger.error(createLog(ErrorCode.TOKEN_NOT_FOUND, `token: ${token}.`, null));
            return reject(ErrorCode.TOKEN_NOT_FOUND);
          }
          return resolve(true);
        })
        .catch((err: MongooseError) => {
          // error retireving token
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, token, err.message));
          return reject(err);
        });
    });
  }
}
