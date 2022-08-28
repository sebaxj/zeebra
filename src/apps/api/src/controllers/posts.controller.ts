/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { HttpStatus } from '../utils/constants';
import { Request, Response } from 'express';
import { response } from '../interfaces/responseDto.interface';
import { IPost, Post } from '../models/post.model';
import { HydratedDocument, MongooseError } from 'mongoose';
import { Logger, createLog } from '../utils/logger';
import AWS from 'aws-sdk';
import { UserRelationship } from '../models/userRelationship.model';
import { User } from '../models/user.model';

// log error constants
const MONGOOSE_ERROR = 'Mongoose error.';
const AWS_ERROR = 'AWS error.';
const POST_NOT_FOUND = 'Post not found.';
const RELATIONSHIP_NOT_FOUND = 'User Relationsip not found.';

//--------
// POST '/create'
//--------
// TODO: why can't the TypedRequestBody be used here?
export const createPost = (req: any, res: Response) => {
  if (req.file === undefined) {
    res.status(HttpStatus.BAD_REQUEST).send({
      message: 'No file uploaded.',
    });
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
      Logger.error(createLog(MONGOOSE_ERROR, `Owner: ${newPost.owner}.`, err));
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
        Logger.error(createLog(POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, POST_NOT_FOUND, null));
      }

      return res.status(HttpStatus.OK).json(response(updatedPost, null, null));
    })
    .catch((err: MongooseError) => {
      // error updating the post
      Logger.error(createLog(MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, err));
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
        Logger.error(createLog(POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
        return res.status(HttpStatus.NOT_FOUND).json(response(null, POST_NOT_FOUND, null));
      } else if (post.owner === req.body.jwt.id) {
        // post found and owner is the current user
        return res.status(HttpStatus.OK).json(response(post, null, null));
      }

      // else, find the user relationship between the current user and the owner of the post
      try {
        const postOwner = await User.findById(post.owner).lean().exec();
        const userRelationship = await UserRelationship.find({
          $or: [
            { primaryUserId: post.owner, secondaryUserId: req.body.jwt.id },
            { primaryUserId: req.body.jwt.id, secondaryUserId: post.owner },
          ],
        })
          .lean()
          .exec();
        if (userRelationship === null) {
          // user relationship not found
          Logger.error(
            createLog(
              RELATIONSHIP_NOT_FOUND,
              `Primary user ID: ${post.owner}. Secondary user ID: ${req.body.jwt.id}.`,
              null,
            ),
          );
          return res.status(HttpStatus.NOT_FOUND).json(response(null, 'User relationship not found.', null));
        } else if (
          postOwner === null ||
          (postOwner.private === true &&
            userRelationship.some((doc) => {
              (doc.primaryUserId === req.body.jwt.id && doc.following === false) || doc.blocked === true;
            }))
        ) {
          // post owner is private and the current user is not following the owner
          Logger.error(createLog(POST_NOT_FOUND, `Post ID: ${req.params.id}.`, null));
          return res.status(HttpStatus.NOT_FOUND).json(response(null, POST_NOT_FOUND, null));
        } else {
          // return the post
          return res.status(HttpStatus.OK).json(response(post, null, null));
        }
      } catch (err: unknown | MongooseError) {
        // error finding the user relationship
        Logger.error(createLog(MONGOOSE_ERROR, `Post Owner: ${post.owner}.`, err));
        return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
      }
    })
    .catch((err: MongooseError) => {
      // error finding the post
      Logger.error(createLog(MONGOOSE_ERROR, `Post ID: ${req.params.id}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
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
  // check if post exists and is owned by the user
  Post.findOneAndDelete({ _id: req.params.id, owner: req.body.jwt.id })
    .lean()
    .exec()
    .then((post: IPost | any) => {
      if (post === undefined) {
        // post not found
        return res.status(HttpStatus.NOT_FOUND).json(response(null, HttpStatus.NOT_FOUND, null));
      }

      // extract post Key for S3
      const postKey = post.media.split('/').pop();

      // delete the post from AWS
      AWS.config.update({
        region: 'us-east-1',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      });
      const s3 = new AWS.S3();
      const params = {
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
              return res.status(HttpStatus.OK).json(response(post, null, null));
            })
            .catch((err: unknown) => {
              // error deleting the post in S3
              Logger.error(createLog(AWS_ERROR, `Post: ${postKey}.`, err));
              return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
            });
        })
        .catch((err: unknown) => {
          // error finding the post in S3
          Logger.error(createLog(AWS_ERROR, `Post: ${postKey}.`, err));
          return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
        });
    })
    .catch((err: MongooseError) => {
      // eror finding the post
      Logger.error(createLog(MONGOOSE_ERROR, `Owner: ${req.body.jwt.id}.`, err));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
    });
};
