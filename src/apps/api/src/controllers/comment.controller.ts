/*
 * This file contains the functions for the 'comment' endpoint.
 * These are used in 'comment.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus, ErrorCode } from '../utils/constants';
import { Request, Response } from 'express';
import { response } from '../interfaces/responseDto.interface';
import { IPost, Post } from '../models/post.model';
import { HydratedDocument, MongooseError, Schema } from 'mongoose';
import { Logger, createLog } from '../utils/logger';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { IUser, User } from '../models/user.model';
import { IComment, Comment } from '../models/comment.model';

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
            } else if (
              owner?.private === true &&
              (userRelationship?.some((doc) => {
                (doc !== null && doc.primaryUserId === currentUserId && doc.following === false) ||
                  doc.blocked === true;
              }) ??
                false)
            ) {
              // user is blocked, or the owner is private and the user is not following the owner
              resolve(true);
            }
            resolve(false);
          })
          .catch((userRelationshipErr: MongooseError) => {
            // error finding user relationship
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userRelationshipErr.message, userRelationshipErr.stack));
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
// POST '/:id/comment'
//--------
export const createComment = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then((post: IPost | any) => {
      checkForBlockedRelationship(post?.owner as Schema.Types.ObjectId, req.cookies.jwt.id)
        .then((blocked: boolean) => {
          if (blocked === true) {
            // return post not found
            Logger.info(createLog(ErrorCode.BLOCKED_ERROR, '', null));
            return res.status(HttpStatus.FORBIDDEN).json(response(null, ErrorCode.BLOCKED_ERROR, null));
          }

          // create comment
          const newComment: HydratedDocument<IComment> = new Comment({
            text: req.body.text,
            owner: req.cookies.jwt.id,
            postId: req.params.id,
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
              Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, commentErr.message, commentErr.stack));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, ErrorCode.MONGOOSE_ERROR, null));
            });
        })
        .catch((blockedRelationshipErr: Error) => {
          // error checking for blocked relationship
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, blockedRelationshipErr.message, blockedRelationshipErr.stack),
          );
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, ErrorCode.MONGOOSE_ERROR, null));
        });
    })
    .catch((postErr: MongooseError) => {
      // error finding post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postErr.message, postErr.stack));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, ErrorCode.MONGOOSE_ERROR, null));
    });
};

//--------
// PUT '/:id/comment'
//--------
export const updateComment = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment/like'
//--------
export const likeComment = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment/unlike'
//--------
export const unlikeComment = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment/report'
//--------
export const reportComment = (req: Request, res: Response) => {};

//--------
// DELETE '/:id/comment'
//--------
export const deleteComment = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment-reply'
//--------
export const createCommentReply = (req: Request, res: Response) => {};

//--------
// PUT '/:id/comment-reply'
//--------
export const updateCommentReply = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment-reply/like'
//--------
export const likeCommentReply = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment-reply/unlike'
//--------
export const unlikeCommentReply = (req: Request, res: Response) => {};

//--------
// POST '/:id/comment-reply/report'
//--------
export const reportCommentReply = (req: Request, res: Response) => {};

//--------
// DELETE '/:id/comment-reply'
//--------
export const deleteCommentReply = (req: Request, res: Response) => {};
