/*
 * This file contains the functions for the 'index' endpoint.
 * These are used in 'index.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { Request, Response } from 'express';
import { response } from '../types/responseDto.interface';
import { PostMapper } from '../mappers/post.mapper';
import { PostService } from '../services/post.service';
import { HttpStatus } from '../utils/constants';
import UserService from '../services/user.service';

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
    return res.status(HttpStatus.SERVER_UNAVAILABLE).json(response(null, healthcheck, null));
  }
};

//--------
// GET '/feed'
//--------
export const getFeed = async (req: Request, res: Response) => {
  try {
    // get all filtered posts
    const postResponsesDomain: PostTypes.PopulatedPostResponseDomain[] =
      await postService.getAllPostsByFilters(
        postMapper.postRequestDtoToDomain({
          owner: req.query.user !== undefined ? (req.query.user as string) : undefined,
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
// GET '/feed/new'
//--------
export const generateFeed = async (req: Request, res: Response) => {
  try {
    // get all filtered posts
    const postResponsesDomain: PostTypes.PopulatedPostResponseDomain[] =
      await postService.generateFeed(req.body.jwt.id, req.body.coordinates);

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

export const getCsrfToken = async (req: Request, res: Response) => {
  // get the csrf token
  const csrfToken = req.csrfToken();

  // return OK response
  return res.status(HttpStatus.OK).json(response(csrfToken, null, null));
};
