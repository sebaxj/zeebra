/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus, ErrorCode } from '../utils/constants';
import { Request, Response } from 'express';
import { response } from '../interfaces/responseDto.interface';
import { IPost, Post } from '../models/post.model';
import { HydratedDocument, MongooseError, Schema } from 'mongoose';
import { Logger, createLog } from '../utils/logger';
import AWS from 'aws-sdk';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { IUser, User } from '../models/user.model';
import { ILikedPost, LikedPost } from '../models/likedPost.model';
import { ISavedPost, SavedPost } from '../models/savedPost.model';
import { IReportedPost, ReportedPost } from '../models/reportedPost.model';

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
// POST '/create'
//--------
// TODO: why can't the TypedRequestBody be used here?
export const createPost = (req: any, res: Response) => {
  if (req.file === undefined) {
    Logger.error(createLog(ErrorCode.AWS_ERROR, `Post Owner: ${req.body.owner}.`, null));
    return res.status(HttpStatus.BAD_REQUEST).json(response(null, 'Error uploading the post to S3.', null));
  }

  // else, create a new post
  const newPost: HydratedDocument<IPost> = new Post({
    media: req.file.location,
    owner: req.body.owner,
    location: req.body.location,
    tags: req.body.tags,
    taggedUsers: req.body.taggedUsers,
  });

  // save the post to the Post collection
  newPost
    .save()
    .then((savedPost: IPost) => {
      // return the saved post
      res.status(HttpStatus.CREATED).json(response(savedPost, null, null));
    })
    .catch((err: MongooseError) => {
      // error saving the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Owner: ${newPost.owner}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
};

//--------
// PUT '/:id'
//--------
export const updatePost = (req: Request, res: Response) => {
  // check that the post exists and that the user is the owner of the post
  Post.findOneAndUpdate(
    { _id: req.params.id, owner: req.body.jwt.id },
    { $set: req.body },
    { runValidators: true, new: true },
  )
    .lean()
    .exec()
    .then((updatedPost: IPost | any) => {
      if (updatedPost === undefined) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      }

      return res.status(HttpStatus.OK).json(response(updatedPost, null, null));
    })
    .catch((err: MongooseError) => {
      // error updating the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
};

//--------
// GET '/:id'
//--------
export const getPost = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === null) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      } else if (post.owner === req.body.jwt.id) {
        // post found and owner is the current user
        return res.status(HttpStatus.OK).json(response(post, null, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const blockedRelationship = await checkForBlockedRelationship(post.owner, req.body.jwt.id);
        if (blockedRelationship === true) {
          // user relationship not found or is blocked
          Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
        }
        return res.status(HttpStatus.OK).json(response(post, null, null));
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, userRelationshipErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((postErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, postErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, postErr, null));
    });
};

//--------
// GET '/p/all?user=userId&filter=filter'
//--------
export const getAllPosts = (req: Request, res: Response) => {
  // get the user ID from the users collection
  User.findOne({ username: req.query.user })
    .lean()
    .exec()
    .then((user: IUser | any) => {
      // get all posts for the user and matching filters (if any)
      if (req.query.filter?.length === 0) {
        Post.find({ owner: user._id })
          .lean()
          .exec()
          .then(async (posts: IPost[] | any) => {
            if (posts === null) {
              // post not found
              Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `User ID: ${user._id}.`, null));
              return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
            } else if (user._id === req.body.jwt.id) {
              // post found and owner is the current user
              return res.status(HttpStatus.OK).json(response(posts, null, null));
            }

            // else, find the user relationship between the current user and the owner of the post
            try {
              const blockedRelationship = await checkForBlockedRelationship(user._id, req.body.jwt.id);
              if (blockedRelationship === true) {
                // user relationship not found or is blocked
                Logger.error(
                  createLog(
                    ErrorCode.POST_NOT_FOUND,
                    `Requested User ID: ${user._id}. Current User ID: ${req.body.jwt.id}`,
                    null,
                  ),
                );
                return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
              }
              return res.status(HttpStatus.OK).json(response(posts, null, null));
            } catch (userRelationshipErr: unknown | MongooseError) {
              // error finding the user relationship
              Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Posts Owner: ${user._id}.`, userRelationshipErr));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
            }
          })
          .catch((postErr: MongooseError) => {
            // error finding the posts
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Owner ID: ${user._id}.`, postErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, postErr, null));
          });
      } else {
        // get the filters from the query string
        const queryString = req.query.filter as string;
        const filters = queryString.split(' ');

        Post.find({ owner: user._id, tags: { $in: filters } })
          .lean()
          .exec()
          .then(async (posts: IPost[] | any) => {
            if (posts === null) {
              // post not found
              Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `User ID: ${user._id}.`, null));
              return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
            } else if (user._id === req.body.jwt.id) {
              // post found and owner is the current user
              return res.status(HttpStatus.OK).json(response(posts, null, null));
            }

            // else, find the user relationship between the current user and the owner of the post
            try {
              const blockedRelationship = await checkForBlockedRelationship(user._id, req.body.jwt.id);
              if (blockedRelationship === true) {
                // user relationship not found or is blocked
                Logger.error(
                  createLog(
                    ErrorCode.POST_NOT_FOUND,
                    `Requested User ID: ${user._id}. Current User ID: ${req.body.jwt.id}`,
                    null,
                  ),
                );
                return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
              }
              return res.status(HttpStatus.OK).json(response(posts, null, null));
            } catch (userRelationshipErr: unknown | MongooseError) {
              // error finding the user relationship
              Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Posts Owner: ${user._id}.`, userRelationshipErr));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
            }
          })
          .catch((postErr: MongooseError) => {
            // error finding the posts
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Owner ID: ${user._id}.`, postErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, postErr, null));
          });
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the user
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Username: ${req.query.user}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// GET '/p/liked?filter=filter1+filter2...'
//--------
export const getLikedPosts = (req: Request, res: Response) => {
  if (req.query.filter?.length === 0) {
    // get the liked posts for the current user without filters
    LikedPost.find({ likedById: req.body.jwt.id })
      .lean()
      .populate({ path: 'postId' })
      .exec()
      .then((posts: ILikedPost[] | any) => {
        // extract the post documents
        posts = posts
          .map((post: ILikedPost) => {
            return post.postId;
          })
          .filter(Boolean);
        return res.status(HttpStatus.OK).json(response(posts, null, null));
      })
      .catch((err: MongooseError) => {
        // error finding the liked posts
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  } else {
    // get the filters from the query string
    const queryString = req.query.filter as string;
    const filters = queryString.split(' ');

    // get the liked posts for the current user with filters
    LikedPost.find({ likedById: req.body.jwt.id })
      .populate({ path: 'postId', match: { tags: { $in: filters } } })
      .lean()
      .exec()
      .then((posts: IPost[] | any) => {
        // extract the post documents
        posts = posts
          .map((post: ILikedPost) => {
            return post.postId;
          })
          .filter(Boolean);
        return res.status(HttpStatus.OK).json(response(posts, null, null));
      })
      .catch((err: MongooseError) => {
        // error finding the liked posts
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  }
};

//--------
// GET '/p/saved?filter=filter1+filter2...'
//--------
export const getSavedPosts = (req: Request, res: Response) => {
  if (req.query.filter?.length === 0) {
    // get the saved posts for the current user without filters
    SavedPost.find({ savedById: req.body.jwt.id })
      .lean()
      .populate({ path: 'postId' })
      .exec()
      .then((posts: ISavedPost[] | any) => {
        // extract the post documents
        posts = posts
          .map((post: ISavedPost) => {
            return post.postId;
          })
          .filter(Boolean);
        return res.status(HttpStatus.OK).json(response(posts, null, null));
      })
      .catch((err: MongooseError) => {
        // error finding the saved posts
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  } else {
    // get the filters from the query string
    const queryString = req.query.filter as string;
    const filters = queryString.split(' ');

    // get the saved posts for the current user with filters
    SavedPost.find({ savedById: req.body.jwt.id })
      .lean()
      .populate({ path: 'postId', match: { tags: { $in: filters } } })
      .exec()
      .then((posts: IPost[] | any) => {
        // extract the post documents
        posts = posts
          .map((post: ISavedPost) => {
            return post.postId;
          })
          .filter(Boolean);
        return res.status(HttpStatus.OK).json(response(posts, null, null));
      })
      .catch((err: MongooseError) => {
        // error finding the saved posts
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      });
  }
};

//--------
// POST '/:id/like'
//--------
export const likePost = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === null) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const blockedRelationship = await checkForBlockedRelationship(post.owner, req.body.jwt.id);
        if (blockedRelationship === true) {
          // user relationship not found or is blocked
          Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
        }

        // create likedPost document
        // TODO: maybe add a "liked" field to the LikedPost model and toggle that?
        LikedPost.findOneAndUpdate(
          { postId: post._id, owner: post.owner, likedById: req.body.jwt.id },
          { $set: { postId: post._id, owner: post.owner, likedById: req.body.jwt.id } },
          { upsert: true, new: true, runValidators: true },
        )
          .lean()
          .exec()
          .then((likedPost: ILikedPost | any) => {
            return res.status(HttpStatus.OK).json(response(likedPost, null, null));
          })
          .catch((likedPostErr: MongooseError) => {
            // error creating the liked post document
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, likedPostErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, likedPostErr, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, userRelationshipErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// DELETE '/:id/unlike'
//--------
export const unlikePost = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === null) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const blockedRelationship = await checkForBlockedRelationship(post.owner, req.body.jwt.id);
        if (blockedRelationship === true) {
          // user relationship not found or is blocked
          Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
        }

        // delete likedPost document
        // TODO: maybe add a "liked" field to the LikedPost model and toggle that?
        LikedPost.findOneAndDelete({ postId: post._id, owner: post.owner, likedById: req.body.jwt.id })
          .lean()
          .exec()
          .then((likedPost: ILikedPost | any) => {
            return res.status(HttpStatus.OK).json(response(likedPost, null, null));
          })
          .catch((likedPostErr: MongooseError) => {
            // error deleting the liked post document
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, likedPostErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, likedPostErr, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, userRelationshipErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// POST '/:id/save'
//--------
export const savePost = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === null) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const blockedRelationship = await checkForBlockedRelationship(post.owner, req.body.jwt.id);
        if (blockedRelationship === true) {
          // user relationship not found or is blocked
          Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
        }

        // create savedPost document
        // TODO: maybe add a "liked" field to the LikedPost model and toggle that?
        SavedPost.findOneAndUpdate(
          { postId: post._id, owner: post.owner, savedById: req.body.jwt.id },
          { $set: { postId: post._id, owner: post.owner, savedById: req.body.jwt.id } },
          { upsert: true, new: true, runValidators: true },
        )
          .lean()
          .exec()
          .then((savedPost: ISavedPost | any) => {
            return res.status(HttpStatus.OK).json(response(savedPost, null, null));
          })
          .catch((savedPostErr: MongooseError) => {
            // error creating the saved post document
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, savedPostErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, savedPostErr, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, userRelationshipErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// DELETE '/:id/unsave'
//--------
export const unsavePost = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === null) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const blockedRelationship = await checkForBlockedRelationship(post.owner, req.body.jwt.id);
        if (blockedRelationship === true) {
          // user relationship not found or is blocked
          Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
        }

        // delete savedPost document
        // TODO: maybe add a "liked" field to the LikedPost model and toggle that?
        SavedPost.findOneAndDelete({ postId: post._id, owner: post.owner, savedById: req.body.jwt.id })
          .lean()
          .exec()
          .then((savedPost: ISavedPost | any) => {
            return res.status(HttpStatus.OK).json(response(savedPost, null, null));
          })
          .catch((savedPostErr: MongooseError) => {
            // error deleting the saved post document
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, savedPostErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, savedPostErr, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, userRelationshipErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// POST '/:id/report'
//--------
export const reportPost = (req: Request, res: Response) => {
  Post.findById(req.params.id)
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === null) {
        // post not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const blockedRelationship = await checkForBlockedRelationship(post.owner, req.body.jwt.id);
        if (blockedRelationship === true) {
          // user relationship not found or is blocked
          Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
        }

        // create reportedPost document
        ReportedPost.findOneAndUpdate(
          { postId: post._id, owner: post.owner, reportedById: req.body.jwt.id },
          { $set: { postId: post._id, owner: post.owner, reportedById: req.body.jwt.id } },
          { upsert: true, new: true, runValidators: true },
        )
          .lean()
          .exec()
          .then((reportedPost: IReportedPost | unknown) => {
            return res.status(HttpStatus.OK).json(response(reportedPost, null, null));
          })
          .catch((reportedPostErr: MongooseError) => {
            // error creating the reported post document
            Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, reportedPostErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, reportedPostErr, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, userRelationshipErr));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};

//--------
// DELETE '/:id/delete'
//--------
export const deletePost = (req: Request, res: Response) => {
  // check if post exists and is owned by the user
  Post.findOneAndDelete({ _id: req.params.id, owner: req.body.jwt.id })
    .lean()
    .exec()
    .then(async (post: IPost | any) => {
      if (post === undefined) {
        // post not found
        return res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
      }

      // delete all interactions with the post
      const numLikedPostDocumentsDeleted = await LikedPost.deleteMany({ postId: post._id }).exec();
      const numSavedPostDocumentsDeleted = await SavedPost.deleteMany({ postId: post._id }).exec();
      const numReportedPostDocumentsDeleted = await ReportedPost.deleteMany({ postId: post._id }).exec();

      // extract post Key for S3
      const postKey = post.media.split('/').pop();

      // delete the post from AWS
      AWS.config.update({
        region: 'us-east-1',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      });
      const s3 = new AWS.S3();
      const params: AWS.S3.Types.HeadObjectRequest = {
        Bucket: 'the-map-project-posts',
        Key: postKey,
      };

      s3.headObject(params)
        .promise()
        .then(() => {
          s3.deleteObject(params)
            .promise()
            .then(() => {
              // post deleted
              return res.status(HttpStatus.OK).json(
                response(
                  {
                    post,
                    numLikedPostDocumentsDeleted,
                    numSavedPostDocumentsDeleted,
                    numReportedPostDocumentsDeleted,
                  },
                  null,
                  null,
                ),
              );
            })
            .catch((S3DeletingErr: unknown) => {
              // error deleting the post in S3
              Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${postKey}.`, S3DeletingErr));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, S3DeletingErr, null));
            });
        })
        .catch((S3FindingErr: unknown) => {
          // error finding the post in S3
          Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${postKey}.`, S3FindingErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, S3FindingErr, null));
        });
    })
    .catch((userErr: MongooseError) => {
      // eror finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Owner: ${req.body.jwt.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr, null));
    });
};
