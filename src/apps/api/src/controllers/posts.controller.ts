/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus } from '../utils/constants';
import { Request, Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import { response } from '../interfaces/responseDto.interface';
import { IPost, Post } from '../models/post.model';
import { HydratedDocument, MongooseError } from 'mongoose';
import { Logger, createLog } from '../utils/logger';

// log error constants
const MONGOOSE_ERROR = 'Mongoose error.';

//--------
// POST '/create'
//--------
export const createPost = (
  req: TypedRequestBody<{
    jwt: string;
    media: string;
    owner: string;
    location: string;
    tags: string[];
    taggedUsers?: string[];
  }>,
  res: Response,
) => {
  // create a new post
  const newPost: HydratedDocument<IPost> = new Post({
    media: req.body.media,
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
      Logger.error(createLog(MONGOOSE_ERROR, `Owner: ${newPost.owner}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
};

//--------
// PUT '/:id'
//--------
export const updatePost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// GET '/:id'
//--------
export const getPost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// POST '/:id/like'
//--------
export const likePost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// PUT '/:id/unlike'
//--------
export const unlikePost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// POST '/:id/save'
//--------
export const savePost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// PUT '/:id/unsave'
//--------
export const unsavePost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// POST '/:id/report'
//--------
export const reportPost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};

//--------
// DELETE '/:id/delete'
//--------
export const deletePost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
};
