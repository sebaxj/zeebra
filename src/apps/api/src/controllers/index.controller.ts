/*
 * This file contains the functions for the 'index' endpoint.
 * These are used in 'index.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { Request, Response } from 'express';
import { MongooseError } from 'mongoose';
import { response } from '../types/responseDto.interface';
import { PostMapper } from '../mappers/post.mapper';
import { IPost, Post } from '../models/post.model';
import { IUserRelationship, UserRelationship } from '../models/userRelationship.model';
import { PostService } from '../services/post.service';
import { ErrorCode, HttpStatus } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import { UserService } from '../services/user.service';

const postMapper = new PostMapper();
const userService = new UserService();
const postService = new PostService(postMapper, userService);

//--------
// Healthcheck
//--------
export const healthCheck = (req: Request, res: Response) => {
  const healthcheck = {
    uptime: process.uptime(),
    message: 'OK',
    timestamp: Date.now(),
  };
  try {
    return res.status(HttpStatus.OK).json(response(healthcheck, null, null));
  } catch (err: unknown) {
    healthcheck.message = err as string;
    res.status(HttpStatus.SERVER_UNAVAILABLE).json(response(null, healthcheck, null));
  }
};

//--------
// GET '/feed'
//--------
export const getFeed = async (req: Request, res: Response) => {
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

export const deprecatedGetFeed = async (req: Request, res: Response) => {
  // get following ids (if any)
  let followingIds: string[] = [];
  if (req.query.scope === 'friends') {
    try {
      const followers: IUserRelationship[] = await UserRelationship.find({
        primaryUserId: req.body.jwt.id,
        following: true,
      });
      followingIds = followers.map((follower: IUserRelationship) => {
        return follower.secondaryUserId.toString();
      });
      // add current user id to following ids
      followingIds.push(req.body.jwt.id);
    } catch (getFollowingErr: any) {
      Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, getFollowingErr.message, getFollowingErr.stack));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, getFollowingErr.message, null));
    }
  }

  // get recent posts only (5 days old or newer)
  const recentlyDatedPosts = new Date();
  recentlyDatedPosts.setDate(recentlyDatedPosts.getDate() - 5);

  // extract the query parameters
  const queryParameters = {
    tags: (req.query.filter as string) ? { $in: (req.query.filter as string).split(' ') } : null,
    location: (req.query.location as string) ? (req.query.location as string).toUpperCase() : null,
    owner: followingIds.length > 0 ? { $in: followingIds } : null,
    createdAt: { $gte: recentlyDatedPosts },
  };

  // filter out null or undefined values
  Object.keys(queryParameters).forEach((key: string) => {
    queryParameters[key as keyof typeof queryParameters]
      ? {}
      : delete queryParameters[key as keyof typeof queryParameters];
  });

  Post.find(queryParameters)
    .sort({ createdAt: -1 })
    .populate('owner')
    .lean()
    .exec()
    .then((posts: IPost[] | any) => {
      if (posts === null) {
        // posts not found
        Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Query: ${queryParameters}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, ErrorCode.POST_NOT_FOUND, null));
      } else if (req.query.scope === 'friends') {
        // all posts are from following users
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

export const getCsrfToken = async (req: Request, res: Response) => {
  // get the csrf token
  const csrfToken = req.csrfToken();

  // return OK response
  return res.status(HttpStatus.OK).json(response(csrfToken, null, null));
};
