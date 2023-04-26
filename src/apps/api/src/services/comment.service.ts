import { MongooseError } from 'mongoose';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import { Comment } from '../models/comment.model';
import { CommentReply } from '../models/commentReply.model';

export default class CommentService {
  /**
   * Private method to delete all comments by owner
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllCommentsByOwnerFromDatabase(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      Comment.deleteMany({ owner: owner })
        .exec()
        .then((deleteResult: object) => {
          resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, owner, err.message));
          reject(err);
        });
    });
  }

  /**
   * Private method to delete all comment replies by owner
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllCommentRepliesByOwnerFromDatabase(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      CommentReply.deleteMany({ owner: owner })
        .exec()
        .then((deleteResult: object) => {
          resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, owner, err.message));
          reject(err);
        });
    });
  }

  /**
   * Function to delete all comments and comment replies by owner
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllCommentsByOwner(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      Promise.all([
        this.deleteAllCommentsByOwnerFromDatabase(owner),
        this.deleteAllCommentRepliesByOwnerFromDatabase(owner),
      ])
        .then((deleteResults: object[]) => {
          resolve(deleteResults);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, owner, err.message));
          reject(err);
        });
    });
  }
}
