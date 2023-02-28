/*
 * This file contains the functions for the 'comment' endpoint.
 * These are used in 'comment.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus, ErrorCode } from '../utils/constants';
import { Request, Response } from 'express';
import { response } from '../types/responseDto.interface';
import { IPost, Post } from '../models/post.model';
import { HydratedDocument, MongooseError, Schema } from 'mongoose';
import { Logger, createLog } from '../utils/logger';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { IUser, User } from '../models/user.model';
import { IComment, Comment } from '../models/comment.model';
import { ILikedComment, LikedComment } from '../models/likedComment.model';
import { IReportedComment, ReportedComment } from '../models/reportedComment.model';
import { CommentReply, ICommentReply } from '../models/commentReply.model';
import { ILikedCommentReply, LikedCommentReply } from '../models/likedCommentReply.model';
import { IReportedCommentReply, ReportedCommentReply } from '../models/reportedCommentReply.model';

/**
 * Check for a blocked relationhsip either way between the post owner and the current user.
 * @param ownerId The post owner.
 * @param currentUserId The current user.
 * @returns True if the relationship is blocked, false otherwise.
 * @throws Mongoose error.
 */
async function checkForBlockedRelationship(
  ownerId: Schema.Types.ObjectId,
  currentUserId: Schema.Types.ObjectId,
): Promise<boolean> {
  return new Promise<boolean>((resolve, reject) => {
    User.findById(ownerId, 'private')
      .lean()
      .exec()
      .then((owner: IUser | null) => {
        if (owner === null) {
          // no owner found
          reject(new Error('Owner not found.'));
        }

        // check for blocked relationship
        UserRelationship.find({
          $or: [
            { primaryUserId: ownerId, secondaryUserId: currentUserId },
            { primaryUserId: currentUserId, secondaryUserId: ownerId },
          ],
        })
          .lean()
          .exec()
          .then((userRelationship: IUserRelationship[] | null) => {
            if (userRelationship === null && owner?.private === true) {
              // no relationship found and owner is private
              resolve(true);
            }
            // else, check for a blocked relationship or private owner
            userRelationship?.forEach((doc) => {
              if (
                (doc.primaryUserId.toString() === ownerId.toString() &&
                  doc.secondaryUserId.toString() === currentUserId.toString() &&
                  doc.blocked === true) ||
                (owner?.private === true &&
                  doc.primaryUserId.toString() === currentUserId.toString() &&
                  doc.secondaryUserId.toString() === ownerId.toString() &&
                  doc.following === false)
              ) {
                resolve(true);
              }
            });

            // else, no blocked relationship found
            resolve(false);
          })
          .catch((userRelationshipErr: MongooseError) => {
            // error finding user relationship
            Logger.error(
              createLog(
                ErrorCode.MONGOOSE_ERROR,
                userRelationshipErr.message,
                userRelationshipErr.stack,
              ),
            );
            reject(userRelationshipErr);
          });
      })
      .catch((ownerErr: MongooseError) => {
        // error finding owner
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, ownerErr.message, ownerErr.stack));
        reject(ownerErr);
      });
  });
}

//--------
// POST '/create'
//--------
export const createComment = (req: Request, res: Response) => {
  Post.findById(req.body.postId)
    .lean()
    .exec()
    .then((post: IPost | any) => {
      checkForBlockedRelationship(post?.owner as Schema.Types.ObjectId, req.body.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return post not found
            Logger.info(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // create comment
          const newComment: HydratedDocument<IComment> = new Comment({
            text: req.body.text,
            owner: req.body.jwt.id,
            postId: req.body.postId,
          });

          // save comment
          newComment
            .save()
            .then((comment: IComment) => {
              // return comment
              return res.status(HttpStatus.OK).json(response(comment, null, null));
            })
            .catch((commentErr: MongooseError) => {
              // error saving comment
              Logger.error(
                createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, commentErr.message, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response(null, blockedRelationshipErr, null));
        });
    })
    .catch((postErr: MongooseError) => {
      // error finding post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postErr.message, postErr.stack));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, ErrorCode.MONGOOSE_ERROR, null));
    });
};

//--------
// PUT '/:id'
//--------
export const updateComment = (req: Request, res: Response) => {
  // check that the comment exists and the user is the owner of the comment
  Comment.findOneAndUpdate(
    { _id: req.params.id, owner: req.body.jwt.id },
    { text: req.body.text },
    { runValidators: true, new: true },
  )
    .lean()
    .exec()
    .then((updatedComment: IComment | null) => {
      if (updateComment === null) {
        // comment not found
        Logger.info(createLog(ErrorCode.COMMENT_NOT_FOUND, '', null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `Comment ID: ${req.params.id}`, null));
      }
      return res.status(HttpStatus.OK).json(response(updatedComment, null, null));
    })
    .catch((commentErr: MongooseError) => {
      // error updating the comment
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentErr.message, null));
    });
};

//--------
// POST '/:id/like'
//--------
export const likeComment = (req: Request, res: Response) => {
  Comment.findById(req.params.id)
    .lean()
    .exec()
    .then((comment: IComment | null) => {
      checkForBlockedRelationship(comment?.owner as Schema.Types.ObjectId, req.body.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return post not found
            Logger.error(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // else, create a liked comment document and save it
          LikedComment.findOneAndUpdate(
            { commentId: req.params.id, likedById: req.body.jwt.id },
            { commentId: req.params.id, likedById: req.body.jwt.id },
            { upsert: true, new: true, runValidators: true },
          )
            .lean()
            .exec()
            .then((likedComment: ILikedComment) => {
              // return liked comment
              return res.status(HttpStatus.OK).json(response(likedComment, null, null));
            })
            .catch((likedCommentErr: MongooseError) => {
              // error saving liked comment
              Logger.error(
                createLog(ErrorCode.MONGOOSE_ERROR, likedCommentErr.message, likedCommentErr.stack),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, likedCommentErr.message, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response(null, blockedRelationshipErr, null));
        });
    })
    .catch((commentErr: MongooseError) => {
      // error finding comment
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentErr.message, null));
    });
};

//--------
// DELETE '/:id/unlike'
//--------
export const unlikeComment = (req: Request, res: Response) => {
  LikedComment.findOneAndDelete({
    commentId: req.params.id,
    likedById: req.body.jwt.id,
  })
    .lean()
    .exec()
    .then((likedComment: ILikedComment | null) => {
      if (likedComment === null) {
        // comment not found
        Logger.info(createLog(ErrorCode.COMMENT_NOT_FOUND, '', null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `Comment ID: ${req.params.id}`, null));
      }

      // else, return the comment
      return res.status(HttpStatus.OK).json(response(likedComment, null, null));
    })
    .catch((likedCommentErr: MongooseError) => {
      // error finding comment
      Logger.error(
        createLog(ErrorCode.MONGOOSE_ERROR, likedCommentErr.message, likedCommentErr.stack),
      );
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, likedCommentErr.message, null));
    });
};

//--------
// POST '/:id/report'
//--------
export const reportComment = (req: Request, res: Response) => {
  Comment.findById(req.params.id)
    .lean()
    .exec()
    .then((comment: IComment | null) => {
      checkForBlockedRelationship(comment?.owner as Schema.Types.ObjectId, req.body.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return comment not found
            Logger.info(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // else, create a reported comment document and save it
          ReportedComment.findOneAndUpdate(
            { commentId: req.params.id, reportedById: req.body.jwt.id },
            { commentId: req.params.id, reportedById: req.body.jwt.id },
            { upsert: true, new: true, runValidators: true },
          )
            .lean()
            .exec()
            .then((reportedComment: IReportedComment) => {
              // return reported comment
              return res.status(HttpStatus.OK).json(response(reportedComment, null, null));
            })
            .catch((reportedCommentErr: MongooseError) => {
              // error saving reported comment
              Logger.error(
                createLog(
                  ErrorCode.MONGOOSE_ERROR,
                  reportedCommentErr.message,
                  reportedCommentErr.stack,
                ),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, reportedCommentErr.message, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response(null, blockedRelationshipErr, null));
        });
    })
    .catch((commentErr: MongooseError) => {
      // error finding comment
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentErr.message, null));
    });
};

//--------
// DELETE '/:id'
//--------
export const deleteComment = (req: Request, res: Response) => {
  Comment.findOneAndDelete({
    _id: req.params.id,
    owner: req.body.jwt.id,
  })
    .lean()
    .exec()
    .then(async (comment: IComment | null) => {
      if (comment === null) {
        // comment not found
        Logger.info(createLog(ErrorCode.COMMENT_NOT_FOUND, '', null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `Comment ID: ${req.params.id}`, null));
      }

      // else, delete the liked comment and comment reply documents and return the comment
      const numLikedCommentsDeleted = await LikedComment.deleteMany({
        commentId: req.params.id,
      }).exec();
      const numCommentRepliesDeleted = await CommentReply.deleteMany({
        commentId: req.params.id,
      }).exec();

      return res
        .status(HttpStatus.OK)
        .json(response({ comment, numLikedCommentsDeleted, numCommentRepliesDeleted }, null, null));
    })
    .catch((commentErr: MongooseError) => {
      // error finding comment
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentErr.message, null));
    });
};

//--------
// POST '/:id/comment-reply'
//--------
export const createCommentReply = (req: Request, res: Response) => {
  Comment.findById(req.params.id)
    .lean()
    .exec()
    .then((comment: IComment | any) => {
      checkForBlockedRelationship(comment?.owner, req.body.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return post not found
            Logger.info(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // create comment
          const newCommentReply: HydratedDocument<ICommentReply> = new CommentReply({
            text: req.body.text,
            owner: req.body.jwt.id,
            commentId: req.params.id,
          });

          // save comment
          newCommentReply
            .save()
            .then((commentReply: ICommentReply) => {
              // return comment
              return res.status(HttpStatus.OK).json(response(commentReply, null, null));
            })
            .catch((commentReplyErr: MongooseError) => {
              // error saving comment
              Logger.error(
                createLog(ErrorCode.MONGOOSE_ERROR, commentReplyErr.message, commentReplyErr.stack),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, commentReplyErr.message, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response(null, blockedRelationshipErr, null));
        });
    })
    .catch((commentErr: MongooseError) => {
      // error finding post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack));
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentErr.message, null));
    });
};

//--------
// PUT '/comment-reply/:id'
//--------
export const updateCommentReply = (req: Request, res: Response) => {
  // check that the comment exists and the user is the owner of the comment
  CommentReply.findOneAndUpdate(
    { _id: req.params.id, owner: req.body.jwt.id },
    { text: req.body.text },
    { runValidators: true, new: true },
  )
    .lean()
    .exec()
    .then((updatedCommentReply: ICommentReply | null) => {
      if (updateCommentReply === null) {
        // comment not found
        Logger.info(createLog(ErrorCode.COMMENT_NOT_FOUND, '', null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `Comment ID: ${req.params.id}`, null));
      }
      return res.status(HttpStatus.OK).json(response(updatedCommentReply, null, null));
    })
    .catch((commentReplyErr: MongooseError) => {
      // error updating the comment
      Logger.error(
        createLog(ErrorCode.MONGOOSE_ERROR, commentReplyErr.message, commentReplyErr.stack),
      );
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentReplyErr.message, null));
    });
};

//--------
// POST '/comment-reply/:id/like'
//--------
export const likeCommentReply = (req: Request, res: Response) => {
  CommentReply.findById(req.params.id)
    .lean()
    .exec()
    .then((commentReply: ICommentReply | null) => {
      checkForBlockedRelationship(commentReply?.owner as Schema.Types.ObjectId, req.body.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return post not found
            Logger.info(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // else, create a liked comment document and save it
          LikedCommentReply.findOneAndUpdate(
            { commentReplyId: req.params.id, likedById: req.body.jwt.id },
            { commentReplyId: req.params.id, likedById: req.body.jwt.id },
            { upsert: true, new: true, runValidators: true },
          )
            .lean()
            .exec()
            .then((likedCommentReply: ILikedCommentReply) => {
              // return liked comment reply
              return res.status(HttpStatus.OK).json(response(likedCommentReply, null, null));
            })
            .catch((likedCommentReplyErr: MongooseError) => {
              // error saving liked comment reply
              Logger.error(
                createLog(
                  ErrorCode.MONGOOSE_ERROR,
                  likedCommentReplyErr.message,
                  likedCommentReplyErr.stack,
                ),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, likedCommentReplyErr.message, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response(null, blockedRelationshipErr, null));
        });
    })
    .catch((commentReplyErr: MongooseError) => {
      // error finding comment reply
      Logger.error(
        createLog(ErrorCode.MONGOOSE_ERROR, commentReplyErr.message, commentReplyErr.stack),
      );
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentReplyErr.message, null));
    });
};

//--------
// DELETE '/comment-reply/:id/unlike'
//--------
export const unlikeCommentReply = (req: Request, res: Response) => {
  LikedCommentReply.findOneAndDelete({
    commentReplyId: req.params.id,
    likedById: req.body.jwt.id,
  })
    .lean()
    .exec()
    .then((likedCommentReply: ILikedCommentReply | null) => {
      if (likedCommentReply === null) {
        // comment not found
        Logger.info(createLog(ErrorCode.COMMENT_NOT_FOUND, '', null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `Comment ID: ${req.params.id}`, null));
      }

      // else, return the comment
      return res.status(HttpStatus.OK).json(response(likedCommentReply, null, null));
    })
    .catch((likedCommentErr: MongooseError) => {
      // error finding comment
      Logger.error(
        createLog(ErrorCode.MONGOOSE_ERROR, likedCommentErr.message, likedCommentErr.stack),
      );
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, likedCommentErr.message, null));
    });
};

//--------
// POST '/comment-reply/:id/report'
//--------
export const reportCommentReply = (req: Request, res: Response) => {
  CommentReply.findById(req.params.id)
    .lean()
    .exec()
    .then((commentReply: ICommentReply | null) => {
      checkForBlockedRelationship(commentReply?.owner as Schema.Types.ObjectId, req.body.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return comment not found
            Logger.info(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res
              .status(HttpStatus.FORBIDDEN)
              .json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // else, create a reported comment document and save it
          ReportedCommentReply.findOneAndUpdate(
            { commentReplyId: req.params.id, reportedById: req.body.jwt.id },
            { commentReplyId: req.params.id, reportedById: req.body.jwt.id },
            { upsert: true, new: true, runValidators: true },
          )
            .lean()
            .exec()
            .then((reportedCommentReply: IReportedCommentReply) => {
              // return reported comment
              return res.status(HttpStatus.OK).json(response(reportedCommentReply, null, null));
            })
            .catch((reportedCommentReplyErr: MongooseError) => {
              // error saving reported comment
              Logger.error(
                createLog(
                  ErrorCode.MONGOOSE_ERROR,
                  reportedCommentReplyErr.message,
                  reportedCommentReplyErr.stack,
                ),
              );
              return res
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .json(response(null, reportedCommentReplyErr.message, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          return res
            .status(HttpStatus.INTERNAL_SERVER_ERROR)
            .json(response(null, blockedRelationshipErr, null));
        });
    })
    .catch((commentReplyErr: MongooseError) => {
      // error finding comment
      Logger.error(
        createLog(ErrorCode.MONGOOSE_ERROR, commentReplyErr.message, commentReplyErr.stack),
      );
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentReplyErr.message, null));
    });
};

//--------
// DELETE '/comment-reply/:id'
//--------
export const deleteCommentReply = (req: Request, res: Response) => {
  CommentReply.findOneAndDelete({
    _id: req.params.id,
    owner: req.body.jwt.id,
  })
    .lean()
    .exec()
    .then(async (commentReply: ICommentReply | null) => {
      if (commentReply === null) {
        // comment not found
        Logger.info(createLog(ErrorCode.COMMENT_NOT_FOUND, '', null));
        return res
          .status(HttpStatus.NOT_FOUND)
          .json(response(null, `Comment ID: ${req.params.id}`, null));
      }

      // else, delete the liked comment and comment reply documents and return the comment
      const numLikedCommentRepliesDeleted = await LikedCommentReply.deleteMany({
        commentReplyId: req.params.id,
      }).exec();

      return res
        .status(HttpStatus.OK)
        .json(response({ commentReply, numLikedCommentRepliesDeleted }, null, null));
    })
    .catch((commentReplyErr: MongooseError) => {
      // error finding comment
      Logger.error(
        createLog(ErrorCode.MONGOOSE_ERROR, commentReplyErr.message, commentReplyErr.stack),
      );
      return res
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(response(null, commentReplyErr.message, null));
    });
};
