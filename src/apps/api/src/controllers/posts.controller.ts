/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus, ErrorCode, AWS_REGION, AWS_S3_BUCKET } from '../utils/constants';
import { Request, Response } from 'express';
import { response } from '../types/responseDto.interface';
import { Logger, createLog } from '../utils/logger';
import AWS from 'aws-sdk';
import { CloudfrontService } from '../services/cloudfront.service';
import { PromiseResult } from 'aws-sdk/lib/request';
import { PostMapper } from '../mappers/post.mapper';
import { PostService } from '../services/post.service';
import UserService from '../services/user.service';

// initialize Services
const cloudFrontService: CloudfrontService = new CloudfrontService();
const postMapper: PostMapper = new PostMapper();
const userService: UserService = new UserService();
const postService: PostService = new PostService(postMapper, userService);

//--------
// POST '/create'
//--------
export const createPost = async (req: Request | any, res: Response) => {
  try {
    if (req.file == undefined) {
      // there was a problem with file upload to s3
      Logger.error(createLog(ErrorCode.AWS_ERROR, `Post Owner: ${req.jwt.id}.`, null));
      return res
        .status(HttpStatus.BAD_REQUEST)
        .json(response(null, 'Error uploading the post to S3.', null));
    }

    // create the new post
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.createPost(
      postMapper.createPostRequestDtoToDomain({
        mediaKey: req.file.location,
        owner: req.jwt.id,
        location: { type: 'Point', coordinates: [req.body.location[0], req.body.location[1]] },
        properties: { name: req.body.name },
        caption: req.body.caption,
        tags: req.body.tags,
        taggedUsers: req.body.taggedUsers,
        // TODO: implement further post privacy classification?
        // privacy: req.body.privacy,
      }),
    );

    // return OK response
    return res
      .status(HttpStatus.CREATED)
      .json(response(postMapper.postResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    console.log(err);
    // delete post uploaded to S3
    // extract post media keys
    const postKeys: string[] = [
      `${req.file.location}-50`,
      `${req.file.location}-250`,
      `${req.file.location}-500`,
      `${req.file.location}-1000`,
    ];

    // configure s3 client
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
          { Key: `posts/${postKeys[0]}` },
          { Key: `posts/${postKeys[1]}` },
          { Key: `posts/${postKeys[2]}` },
          { Key: `posts/${postKeys[3]}` },
        ],
      },
    };

    // delete objects from S3 and CloudFront concurrently
    const deletedPostResponse: Promise<void | PromiseResult<
      AWS.S3.DeleteObjectsOutput,
      AWS.AWSError
    >> = s3
      .deleteObjects(params)
      .promise()
      .catch((S3DeletingErr: unknown) => {
        // error deleting the post in S3
        Logger.error(createLog(ErrorCode.AWS_ERROR, `Post: ${req.file.location}.`, S3DeletingErr));
      });
    const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
      cloudFrontService
        .invalidateFiles(
          process.env.AWS_CLOUDFRONT_DIST_ID as string,
          postKeys.map((key: string) => `/posts/${key}`),
        )
        .catch((cloudFrontErr: unknown) => {
          // error deleting the post in CloudFront
          Logger.error(
            createLog(ErrorCode.AWS_ERROR, `Post: ${req.file.location}.`, cloudFrontErr),
          );
        });

    // wait for both promises to resolve
    Promise.all([deletedPostResponse, cloudFrontResponse]).then(() => {
      // return ERROR response
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
  }
};

//--------
// PUT '/:id'
//--------
export const updatePost = async (req: Request, res: Response) => {
  try {
    // make sure the post owner is the current user
    const postDomain: PostTypes.PostResponseDomain = await postService.getPostById(
      req.params.id as string,
    );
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
        caption: req.body.caption,
        tags: req.body.tags,
        taggedUsers: req.body.taggedUsers,
        privacy: req.body.privacy,
      }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(postMapper.postResponseDomainToDto(postResponseDomain), null, null));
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
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.getPostById(
      req.params.id as string,
    );

    // check for blocked relationship
    const blockedUserRelationship: boolean = await userService.checkBlockedOrPrivateUser(
      req.body.jwt.id,
      postResponseDomain.owner,
    );
    if (blockedUserRelationship === true) {
      // return FORBIDDEN response
      return res
        .status(HttpStatus.FORBIDDEN)
        .json(response(null, ErrorCode.USER_UNAVAILABLE, null));
    }

    // TODO: get similar posts for the same general location, as well as other similar filters to recommend to view next

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(postMapper.postResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/p/search?user=user&filter=filter&location=location'
//--------
export const searchPosts = async (req: Request, res: Response) => {
  try {
    console.log(req.query.filter);
    // get all filtered posts
    const postResponsesDomain: PostTypes.PopulatedPostResponseDomain[] =
      await postService.getAllPostsByFilters(
        postMapper.postRequestDtoToDomain({
          owner: req.query.user as string | undefined,
          tags:
            req.query.filter !== undefined ? (req.query.filter as string).split(' ') : undefined,
          taggedUsers:
            req.query.taggedUsers !== undefined
              ? (req.query.taggedUsers as string).split(' ')
              : undefined,
          coordinates:
            req.query.longitude !== undefined && req.query.latitude !== undefined
              ? [req.query.longitude as unknown as number, req.query.latitude as unknown as number]
              : undefined,
        }),
        req.body.jwt.id,
      );

    // TODO: when getting posts, for each post location, check for non-private posts made at the same location
    // or near-by, made in the last 2 hours, posted by friends or friends of friends.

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
export const getLikedPosts = async (req: Request, res: Response) => {
  try {
    // get all filtered liked posts
    const postResponsesDomain: PostTypes.PostResponseDomain[] =
      await postService.getAllLikedPostsByFilters(
        postMapper.postRequestDtoToDomain({
          tags:
            req.query.filter !== undefined ? (req.query.filter as string).split(' ') : undefined,
          taggedUsers:
            req.query.taggedUsers !== undefined
              ? (req.query.taggedUsers as string).split(' ')
              : undefined,
          location:
            req.query.location !== undefined
              ? (req.query.location as unknown as PostTypes.GeoJSONPoint)
              : undefined,
        }),
        req.body.jwt.id,
      );

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        postResponsesDomain.map((post: PostTypes.PostResponseDomain) => {
          return postMapper.postResponseDomainToDto(post);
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
// GET '/p/saved?filter=filter&location=location'
//--------
export const getSavedPosts = async (req: Request, res: Response) => {
  try {
    // get all filtered liked posts
    const postResponsesDomain: PostTypes.PostResponseDomain[] =
      await postService.getAllSavedPostsByFilters(
        postMapper.postRequestDtoToDomain({
          tags:
            req.query.filter !== undefined ? (req.query.filter as string).split(' ') : undefined,
          taggedUsers:
            req.query.taggedUsers !== undefined
              ? (req.query.taggedUsers as string).split(' ')
              : undefined,
          location:
            req.query.location !== undefined
              ? (req.query.location as unknown as PostTypes.GeoJSONPoint)
              : undefined,
        }),
        req.body.jwt.id,
      );

    // return OK response
    return res.status(HttpStatus.OK).json(
      response(
        postResponsesDomain.map((post: PostTypes.PostResponseDomain) => {
          return postMapper.postResponseDomainToDto(post);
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
// POST '/:id/like'
//--------
export const likePost = async (req: Request, res: Response) => {
  try {
    // get post by id
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.getPostById(
      req.params.id as string,
    );

    // like the post
    const likedPostResponseDomain: PostTypes.LikedPostResponseDomain = await postService.likePost(
      postMapper.createLikedPostRequestDtoToDomain({
        postId: postResponseDomain._id,
        likedById: req.body.jwt.id,
      }),
      postResponseDomain,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(postMapper.likedPostResponseDomainToDto(likedPostResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// DELETE '/:id/unlike'
//--------
export const unlikePost = async (req: Request, res: Response) => {
  try {
    // unlike the post
    const postResponseDomain: PostTypes.LikedPostResponseDomain = await postService.unlikePost(
      postMapper.unlikePostRequestDtoToDomain({
        postId: req.params.id as string,
        likedById: req.body.jwt.id,
      }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(postMapper.likedPostResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// POST '/:id/save'
//--------
export const savePost = async (req: Request, res: Response) => {
  try {
    // get post by id
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.getPostById(
      req.params.id as string,
    );

    // like the post
    const savedPostResponseDomain: PostTypes.SavedPostResponseDomain = await postService.savePost(
      postMapper.createSavedPostRequestDtoToDomain({
        postId: postResponseDomain._id,
        savedById: req.body.jwt.id,
      }),
      postResponseDomain,
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(postMapper.savedPostResponseDomainToDto(savedPostResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// DELETE '/:id/unsave'
//--------
export const unsavePost = async (req: Request, res: Response) => {
  try {
    // unsave the post
    const postResponseDomain: PostTypes.SavedPostResponseDomain = await postService.unsavePost(
      postMapper.unsavePostRequestDtoToDomain({
        postId: req.params.id as string,
        savedById: req.body.jwt.id,
      }),
    );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(response(postMapper.savedPostResponseDomainToDto(postResponseDomain), null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// POST '/:id/report'
//--------
export const reportPost = async (req: Request, res: Response) => {
  try {
    // get post by id
    const postResponseDomain: PostTypes.PostResponseDomain = await postService.getPostById(
      req.params.id as string,
    );

    // report the post
    const reportedPostResponseDomain: PostTypes.ReportedPostResponseDomain =
      await postService.reportPost(
        postMapper.createReportedPostRequestDtoToDomain({
          postId: postResponseDomain._id,
          reportedById: req.body.jwt.id,
        }),
        postResponseDomain,
      );

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          postMapper.reportedPostResponseDomainToDto(reportedPostResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// DELETE '/:id/delete'
//--------
export const deletePost = async (req: Request, res: Response) => {
  try {
    // make sure the post owner is the current user
    const postDomain: PostTypes.PostResponseDomain = await postService.getPostById(
      req.params.id as string,
    );
    if (postDomain.owner.toString() !== (req as Request & { jwt: { id: string } }).jwt.id) {
      Logger.error(
        createLog(
          ErrorCode.UNAUTHORIZED_ERROR,
          `Post Owner: ${postDomain.owner} Requester ID: ${req.body.jwt.id}`,
          null,
        ),
      );
      return res.status(HttpStatus.UNAUTHORIZED).json(response(null, 'Unauthorized.', null));
    }

    // delete post, liked post, saved post, and reported post documents
    const deletedPostResponseDomain: PostTypes.DeletedPostResponseDomain =
      await postService.deletePost(req.params.id as string);

    // extract post media keys
    const postKeys: string[] = [
      deletedPostResponseDomain.deletedPost.mediaKey + '-50',
      deletedPostResponseDomain.deletedPost.mediaKey + '-250',
      deletedPostResponseDomain.deletedPost.mediaKey + '-500',
      deletedPostResponseDomain.deletedPost.mediaKey + '-1000',
    ];

    // configure s3 client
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
          { Key: 'posts/' + postKeys[0] },
          { Key: 'posts/' + postKeys[1] },
          { Key: 'posts/' + postKeys[2] },
          { Key: 'posts/' + postKeys[3] },
        ],
      },
    };

    // delete objects from S3 and CloudFront concurrently
    const deletedPostResponse: Promise<void | PromiseResult<
      AWS.S3.DeleteObjectsOutput,
      AWS.AWSError
    >> = s3
      .deleteObjects(params)
      .promise()
      .catch((S3DeletingErr: unknown) => {
        // error deleting the post in S3
        Logger.error(
          createLog(
            ErrorCode.AWS_ERROR,
            `Post: ${deletedPostResponseDomain.deletedPost.mediaKey}.`,
            S3DeletingErr,
          ),
        );
      });
    const cloudFrontResponse: Promise<void | AWS.CloudFront.CreateInvalidationResult> =
      cloudFrontService
        .invalidateFiles(
          process.env.AWS_CLOUDFRONT_DIST_ID as string,
          postKeys.map((key: string) => '/posts/' + key),
        )
        .catch((cloudFrontErr: unknown) => {
          // error deleting the post in CloudFront
          Logger.error(
            createLog(
              ErrorCode.AWS_ERROR,
              `Post: ${deletedPostResponseDomain.deletedPost.mediaKey}.`,
              cloudFrontErr,
            ),
          );
        });

    // wait for both promises to resolve
    Promise.all([deletedPostResponse, cloudFrontResponse]).then(
      (
        values: [
          void | PromiseResult<AWS.S3.DeleteObjectsOutput, AWS.AWSError>,
          void | AWS.CloudFront.CreateInvalidationResult,
        ],
      ) => {
        // return OK response
        return res.status(HttpStatus.OK).json(
          response(
            {
              deletedPostResponseDomain,
              values,
            },
            null,
            null,
          ),
        );
      },
    );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};
