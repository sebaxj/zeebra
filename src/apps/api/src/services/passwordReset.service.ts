import { MongooseError } from 'mongoose';
import { Token, IToken } from '../models/token.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export class PasswordResetService {
  /**
   * Public static method to find a user by id and update
   * @param {string} userId - the identity of the user
   * @param {string} token - the token to update
   * @returns {Promise<string>} - the token value
   */
  public static updateTokenAndReturn(userId: string, token: string): Promise<string> {
    return new Promise((resolve, reject) => {
      Token.findOneAndUpdate({ userId: userId }, { $set: { token: token } }, { runValidators: true, new: true })
        .lean()
        .exec()
        .then((updatedToken: IToken | null) => {
          if (updatedToken === null) {
            Logger.error(createLog(ErrorCode.TOKEN_NOT_FOUND, `userId: ${userId}.`, null));
            reject(ErrorCode.TOKEN_NOT_FOUND);
          }
          resolve(updatedToken?.token as string);
        })
        .catch((err: MongooseError) => {
          // error updating token
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userId, err.message));
          reject(err);
        });
    });
  }

  /**
   * Public static method to retrieve a token from the database
   * @param {string} tokenId - the id of the token
   * @returns {Promise<string>} - the token value
   */
  public static getToken(tokenId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      Token.findById(tokenId)
        .lean()
        .exec()
        .then((token: IToken | null) => {
          if (token === null) {
            Logger.error(createLog(ErrorCode.TOKEN_NOT_FOUND, `tokenId: ${tokenId}.`, null));
            reject(ErrorCode.TOKEN_NOT_FOUND);
          }
          resolve(token?.token as string);
        })
        .catch((err: MongooseError) => {
          // error retireving token
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, tokenId, err.message));
          reject(err);
        });
    });
  }
}
