/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus, ErrorCode, AWS_REGION, AWS_S3_BUCKET } from '../utils/constants';
import { Request, Response } from 'express';
import { response } from '../interfaces/responseDto.interface';
import { IPost, Post } from '../models/post.model';
import { MongooseError, Schema } from 'mongoose';
import { Logger, createLog } from '../utils/logger';
import AWS from 'aws-sdk';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { IUser, User } from '../models/user.model';
import { ILikedPost, LikedPost } from '../models/likedPost.model';
import { ISavedPost, SavedPost } from '../models/savedPost.model';
import { IReportedPost, ReportedPost } from '../models/reportedPost.model';
import { CloudfrontService } from '../services/cloudfront.service';
import { PromiseResult } from 'aws-sdk/lib/request';
import { PostMapper } from '../mappers/post.mapper';
import { PostService } from '../services/post.service';
import { UserService } from '../services/user.service';

// initialize Services
const cloudFrontService: CloudfrontService = new CloudfrontService();
const postMapper: PostMapper = new PostMapper();
const userService: UserService = new UserService();
const postService: PostService = new PostService(postMapper, userService);

//--------
// POST '/create'
//--------
export const createPost = async (req: any, res: Response) => {
  try {
    if (req.file === undefined) {
      Logger.error(createLog(ErrorCode.AWS_ERROR, `Post Owner: ${req.body.owner}.`, null));
      return res.status(HttpStatus.BAD_REQUEST).json(response(null, 'Error uploading the post to S3.', null));
    }

    // create the new post
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.createPost(
      postMapper.createPostRequestDtoToDomain({
        mediaKey: req.file.location,
        owner: req.body.owner,
        location: req.body.location,
        tags: req.body.tags,
        taggedUsers: req.body.taggedUsers,
      }),
    );

    // return OK response
    res.status(HttpStatus.CREATED).json(response(postMapper.postResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// PUT '/:id'
//--------
export const updatePost = async (req: Request, res: Response) => {
  try {
    // make sure the post owner is the current user
    const postDomain: PostTypes.PostResponseDomain = await postService.getPostById(req.params.id as string);
    if (postDomain.owner.toString() !== req.body.jwt.id) {
      Logger.error(
        createLog(
          ErrorCode.UNAUTHORIZED_ERROR,
          `Post Owner: ${postDomain.owner} Requester ID: ${req.body.jwt.id}`,
          null,
        ),
      );
      return res.status(HttpStatus.UNAUTHORIZED).json(response(null, 'Unauthorized.', null));
    }

    // update the post
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.updatePost(
      req.params.id as string,
      postMapper.updatePostRequestDtoToDomain({
        location: req.body.location,
        caption: req.body.location,
        tags: req.body.tags,
        taggedUsers: req.body.taggedUsers,
      }),
    );

    // return OK response
    res.status(HttpStatus.OK).json(response(postMapper.postResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/:id'
//--------
export const getPost = async (req: Request, res: Response) => {
  try {
    // get the post
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.getPostById(req.params.id as string);

    // check for blocked relationship
    const blockedUserRelationship: boolean = await userService.checkBlockedOrPrivateUser(
      req.body.jwt.id,
      postResponseDomain.owner,
    );
    if (blockedUserRelationship === true) {
      // return FORBIDDEN response
      return res.status(HttpStatus.FORBIDDEN).json(response(null, ErrorCode.USER_UNAVAILABLE, null));
    }

    // return OK response
    return res.status(HttpStatus.OK).json(response(postMapper.postResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/p/all?user=user&filter=filter&location=location'
//--------
export const getAllPosts = async (req: Request, res: Response) => {
  try {
    // get all filtered posts
    const postResponsesDomain: PostTypes.PopulatedPostResponseDomain[] = await postService.getAllPostsByFilters(
      postMapper.postRequestDtoToDomain({
        owner: req.query.user !== undefined ? (req.query.user as string) : undefined,
        tags: req.query.filter !== undefined ? (req.query.filter as string).split(' ') : undefined,
        taggedUsers: req.query.taggedUsers !== undefined ? (req.query.taggedUsers as string).split(' ') : undefined,
        location: req.query.location !== undefined ? (req.query.location as string).toUpperCase() : undefined,
      }),
      req.body.jwt.id,
    );

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        postResponsesDomain.map((post: PostTypes.PopulatedPostResponseDomain) => {
          return postMapper.populatedPostResponseDomainToDto(post);
        }),
        null,
        null,
      ),
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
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
    });
};
