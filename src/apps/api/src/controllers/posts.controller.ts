/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus, ErrorCode, AWS_REGION, AWS_S3_BUCKET } from '../utils/constants';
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
import { CloudfrontService } from '../services/cloudfront.service';
import { PromiseResult } from 'aws-sdk/lib/request';

// initialize CloudFront Service
const cloudFrontService: CloudfrontService = new CloudfrontService();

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
    mediaKey: req.file.location,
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
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err.message, null));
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
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err.message, null));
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
          Logger.error(createLog(ErrorCode.BLOCKED_ERROR, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.FORBIDDEN).json(response(null, ErrorCode.BLOCKED_ERROR, null));
        }
        return res.status(HttpStatus.OK).json(response(post, null, null));
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((postErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, postErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, postErr.message, null));
    });
};

//--------
// GET '/p/all?user=user&filter=filter&location=location'
//--------
// FIX: slow, can we remove the post filtering stage and replace it with a query?
export const getAllPosts = (req: Request, res: Response) => {
  // extract the query parameters
  const queryParameters = {
    owner: req.query.user as string,
    tags: (req.query.filter as string) ? { $in: (req.query.filter as string).split(' ') } : null,
    location: req.query.location as string,
  };

  // filter out null or undefined values
  Object.keys(queryParameters).forEach((key: string) => {
    queryParameters[key as keyof typeof queryParameters]
      ? {}
      : delete queryParameters[key as keyof typeof queryParameters];
  });

  if (queryParameters.location !== undefined) queryParameters.location = queryParameters.location.toUpperCase();

  // get posts
  Post.find(queryParameters)
    .sort({ createdAt: -1 })
    .populate('owner', 'private')
    .lean()
    .exec()
    .then((posts: IPost[] | any) => {
      if (posts === null) {
        // posts not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Query: ${queryParameters}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      } else if (queryParameters.owner === req.body.jwt.id) {
        // posts found and owner is the current user
        return res.status(HttpStatus.OK).json(response(posts, null, null));
      }
      // extract owner IDs
      const ownerIDs: string[] = posts.map((post: IPost | any) => {
        return post.owner._id.toString();
      });

      // check for blocked relationships or private posts
      UserRelationship.find({
        $or: [
          { primaryUserId: req.body.jwt.id, secondaryUserId: { $in: ownerIDs } },
          { primaryUserId: { $in: ownerIDs }, secondaryUserId: req.body.jwt.id },
        ],
      })
        .lean()
        .exec()
        .then((userRelationships: IUserRelationship[] | any) => {
          // remove posts that are blocked or private
          posts = posts.filter((post: IPost | any) => {
            for (let i = 0; i < userRelationships.length; i++) {
              if (
                post.owner.private === true &&
                userRelationships[i].secondaryUserId.toString() === post.owner._id.toString() &&
                userRelationships[i].following === true
              ) {
                return true;
              } else if (
                post.owner.private === false &&
                post.owner._id.toString() !== req.body.jwt.id &&
                userRelationships[i].blocked === true &&
                (userRelationships[i].primaryUserId.toString() === post.owner._id.toString() ||
                  userRelationships[i].secondaryUserId.toString() === post.owner._id.toString())
              ) {
                return false;
              }
            }
            return true;
          });

          // return filtered posts
          return res.status(HttpStatus.OK).json(response(posts, null, null));
        })
        .catch((userRelationshipErr: MongooseError) => {
          // error finding user relationship
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, userRelationshipErr.message, userRelationshipErr.stack));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr.message, null));
        });
    })
    .catch((postsErr: MongooseError) => {
      // error finding the posts
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Query: ${queryParameters}.`, postsErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, postsErr.message, null));
    });
};

//--------
// GET '/p/liked?filter=filter&location=location'
//--------
export const getLikedPosts = (req: Request, res: Response) => {
  // extract the query parameters
  const queryParameters: any = {
    path: 'postId',
    match: {},
  };
  (req.query.filter as string) ? (queryParameters.match.tags = { $in: (req.query.filter as string).split(' ') }) : {};
  (req.query.location as string) ? (queryParameters.match.location = (req.query.location as string).toUpperCase()) : {};
  if (Object.keys(queryParameters.match).length === 0) delete queryParameters.match;

  // get the liked posts for the current user with filters
  LikedPost.find({ likedById: req.body.jwt.id })
    .populate(queryParameters)
    .lean()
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
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err.message, null));
    });
};

//--------
// GET '/p/saved?filter=filter&location=location'
//--------
export const getSavedPosts = (req: Request, res: Response) => {
  // extract the query parameters
  const queryParameters: any = {
    path: 'postId',
    match: {},
  };
  (req.query.filter as string) ? (queryParameters.match.tags = { $in: (req.query.filter as string).split(' ') }) : {};
  (req.query.location as string) ? (queryParameters.match.location = (req.query.location as string).toUpperCase()) : {};
  if (Object.keys(queryParameters.match).length === 0) delete queryParameters.match;

  // get the saved posts for the current user with filters
  SavedPost.find({ savedById: req.body.jwt.id })
    .populate(queryParameters)
    .lean()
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
      // error finding the liked posts
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `User ID: ${req.body.jwt.id}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err.message, null));
    });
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
          Logger.error(createLog(ErrorCode.BLOCKED_ERROR, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.FORBIDDEN).json(response(null, ErrorCode.BLOCKED_ERROR, null));
        }

        // create likedPost document
        LikedPost.findOneAndUpdate(
          { postId: post._id, likedById: req.body.jwt.id },
          { $set: { postId: post._id, likedById: req.body.jwt.id } },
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
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, likedPostErr.message, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr.message, null));
    });
};

//--------
// DELETE '/:id/unlike'
//--------
export const unlikePost = (req: Request, res: Response) => {
  LikedPost.findOneAndDelete({ postId: req.params._id, likedById: req.body.jwt.id })
    .lean()
    .exec()
    .then((likedPost: ILikedPost | any) => {
      return res.status(HttpStatus.OK).json(response(likedPost, null, null));
    })
    .catch((likedPostErr: MongooseError) => {
      // error deleting the liked post document
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, likedPostErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, likedPostErr.message, null));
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
          Logger.error(createLog(ErrorCode.BLOCKED_ERROR, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.FORBIDDEN).json(response(null, ErrorCode.BLOCKED_ERROR, null));
        }

        // create savedPost document
        SavedPost.findOneAndUpdate(
          { postId: post._id, savedById: req.body.jwt.id },
          { $set: { postId: post._id, savedById: req.body.jwt.id } },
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
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, savedPostErr.message, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr.message, null));
    });
};

//--------
// DELETE '/:id/unsave'
//--------
export const unsavePost = (req: Request, res: Response) => {
  SavedPost.findOneAndDelete({ postId: req.params.id, savedById: req.body.jwt.id })
    .lean()
    .exec()
    .then((savedPost: ISavedPost | any) => {
      return res.status(HttpStatus.OK).json(response(savedPost, null, null));
    })
    .catch((savedPostErr: MongooseError) => {
      // error deleting the saved post document
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, savedPostErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, savedPostErr.message, null));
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
          Logger.error(createLog(ErrorCode.BLOCKED_ERROR, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.FORBIDDEN).json(response(null, ErrorCode.BLOCKED_ERROR, null));
        }

        // create reportedPost document
        ReportedPost.findOneAndUpdate(
          { postId: post._id, reportedById: req.body.jwt.id },
          { postId: post._id, reportedById: req.body.jwt.id },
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
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, reportedPostErr.message, null));
          });
      } catch (userRelationshipErr: unknown | MongooseError) {
        // error finding the user relationship
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userRelationshipErr, null));
      }
    })
    .catch((userErr: MongooseError) => {
      // error finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr.message, null));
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

      // delete the post from AWS
      const postKeys: string[] = [
        post.mediaKey + '-50',
        post.mediaKey + '-250',
        post.mediaKey + '-500',
        post.mediaKey + '-1000',
      ];
      AWS.config.update({
        region: AWS_REGION,
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      });
      const s3 = new AWS.S3();
      const params: AWS.S3.DeleteObjectsRequest = {
        Bucket: AWS_S3_BUCKET,
        Delete: {
          Objects: [
            { Key: ('posts/' + postKeys[0]) as string },
            { Key: ('posts/' + postKeys[1]) as string },
            { Key: ('posts/' + postKeys[2]) as string },
            { Key: ('posts/' + postKeys[3]) as string },
          ],
        },
      };

      // delete objects from S3 and CloudFront concurrently
      const deletedPostResponse: Promise<
        PromiseResult<AWS.S3.DeleteObjectsOutput, AWS.AWSError> | Response<any, Record<string, any>>
      > = s3
        .deleteObjects(params)
        .promise()
        .catch((S3DeletingErr: unknown) => {
          // error deleting the post in S3
          Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${post.mediaKey}.`, S3DeletingErr));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, S3DeletingErr, null));
        });

      // delete the post from CloudFront
      const cloudFrontResponse: Promise<AWS.CloudFront.CreateInvalidationResult | Response<any, Record<string, any>>> =
        cloudFrontService
          .invalidateFiles(process.env.AWS_CLOUDFRONT_POSTS_PROD_ID as string, postKeys)
          .catch((cloudFrontErr: unknown) => {
            // error deleting the post in CloudFront
            Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${post.mediaKey}.`, cloudFrontErr));
            return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, cloudFrontErr, null));
          });

      // wait for both promises to resolve
      Promise.all([deletedPostResponse, cloudFrontResponse]).then((values) => {
        return res.status(HttpStatus.OK).json(
          response(
            {
              values,
              numLikedPostDocumentsDeleted,
              numSavedPostDocumentsDeleted,
              numReportedPostDocumentsDeleted,
            },
            null,
            null,
          ),
        );
      });
    })
    .catch((userErr: MongooseError) => {
      // eror finding the post
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Owner: ${req.body.jwt.id}.`, userErr));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, userErr.message, null));
    });
};
