/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus } from '../utils/constants';
import { Request, Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import { response } from '../interfaces/responseDto.interface';

//--------
// POST '/create'
//--------
export const createPost = (req: Request, res: Response) => {
  res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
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
