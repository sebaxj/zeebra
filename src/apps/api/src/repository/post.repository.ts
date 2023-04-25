import { MongoError, ObjectId } from 'mongodb';
import { MongooseError, PipelineStage } from 'mongoose';
import { PostMapper } from '../mappers/post.mapper';
import { ILikedPost, LikedPost } from '../models/likedPost.model';
import { IPost, Post } from '../models/post.model';
import { IReportedPost, ReportedPost } from '../models/reportedPost.model';
import { ISavedPost, SavedPost } from '../models/savedPost.model';
import { IUser } from '../models/user.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export default class PostRepository {
  postMapper: PostMapper;

  constructor(postMapper: PostMapper) {
    this.postMapper = postMapper;
  }

  /**
   * Function to search for posts based on a query
   * @param {PostRequestDomain} postRequestDomain
   * @param {string} requestingUserId
   * @returns {Promise<PostResponseDomain[]>} promise which resolves to an array of post documents
   */
  public async searchPosts(
    postRequestDomain: PostTypes.PostRequestDomain,
    requestingUserId: string,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    try {
      const requestingUserMongoId = new ObjectId(requestingUserId);
      const aggregateQuery: PipelineStage[] = [];

      // build query
      if (postRequestDomain.coordinates) {
        aggregateQuery.push(
          // query for posts within 50 miles of user's location
          {
            $geoNear: {
              near: {
                type: 'Point',
                coordinates: postRequestDomain.coordinates.map((coordinate) =>
                  Number(coordinate),
                ) as [number, number],
              },
              distanceField: 'distance',
              maxDistance: 80000,
              query: {},
              spherical: true,
            },
          },
          {
            $sort: {
              createdAt: -1,
            },
          },
          // get follower relationships for the requesting user as the primaryUserId
          // and the owner as the secondaryUserId
          {
            $lookup: {
              from: 'user-relationships',
              let: {
                ownerId: '$owner',
                requestingUserId: requestingUserMongoId,
              },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $eq: ['$secondaryUserId', '$$ownerId'],
                        },
                        {
                          $eq: ['$primaryUserId', '$$requestingUserId'],
                        },
                        {
                          $eq: ['$following', true],
                        },
                      ],
                    },
                  },
                },
              ],
              as: 'relationship',
            },
          },

          // get blocked relationships involving the owner and the requesting user
          {
            $lookup: {
              from: 'user-relationships',
              let: { ownerId: '$owner' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $or: [
                            {
                              $eq: ['$$ownerId', '$primaryUserId'],
                            },
                            {
                              $eq: ['$$ownerId', '$secondaryUserId'],
                            },
                          ],
                        },
                        { $eq: ['$blocked', true] },
                        {
                          $ne: ['$$ownerId', requestingUserMongoId],
                        },
                      ],
                    },
                  },
                },
              ],
              as: 'blocked_user',
            },
          },

          // filter out posts where the owner is in a blocked relationship with the requesting user
          {
            $match: {
              blocked_user: {
                $eq: [],
              },
            },
          },

          // populate the owner field
          {
            $lookup: {
              from: 'users',
              localField: 'owner',
              foreignField: '_id',
              as: 'owner',
            },
          },
          {
            $addFields: {
              owner: {
                $arrayElemAt: ['$owner', 0],
              },
            },
          },

          // filter out posts from private owners who aren't followed
          {
            $match: {
              $expr: {
                $or: [
                  {
                    $eq: ['$owner.private', false],
                  },
                  {
                    $eq: ['$owner._id', requestingUserMongoId],
                  },
                  {
                    $and: [
                      {
                        $eq: ['$owner.private', true],
                      },
                      {
                        $anyElementTrue: {
                          $map: {
                            input: '$relationship',
                            in: {
                              $and: [
                                {
                                  $eq: ['$$this.secondaryUserId', '$owner._id'],
                                },
                                {
                                  $eq: ['$$this.following', true],
                                },
                              ],
                            },
                          },
                        },
                      },
                    ],
                  },
                ],
              },
            },
          },
          // query liked posts collection for each post
          {
            $lookup: {
              from: 'liked-posts',
              localField: '_id',
              foreignField: 'postId',
              as: 'likedPosts',
            },
          },
          // add a field for the number of likes
          {
            $addFields: {
              numberOfLikes: { $size: '$likedPosts' },
            },
          },
          {
            $limit: 30,
          },
        );
        const geoNearQuery: any = postRequestDomain;
        delete geoNearQuery.coordinates;
        if (geoNearQuery.owner) geoNearQuery.owner = new ObjectId(geoNearQuery.owner);
        (aggregateQuery[0] as { $geoNear: { query: object } }).$geoNear.query = {
          ...postRequestDomain,
        };
      } else {
        const geoNearQuery: any = postRequestDomain;
        if (geoNearQuery.owner) geoNearQuery.owner = new ObjectId(geoNearQuery.owner);
        aggregateQuery.push(
          // query for posts
          {
            $match: {
              ...geoNearQuery,
            },
          },
          {
            $sort: {
              createdAt: -1,
            },
          },
          // get follower relationships for the requesting user as the primaryUserId
          // and the owner as the secondaryUserId
          {
            $lookup: {
              from: 'user-relationships',
              let: {
                ownerId: '$owner',
                requestingUserId: requestingUserMongoId,
              },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $eq: ['$secondaryUserId', '$$ownerId'],
                        },
                        {
                          $eq: ['$primaryUserId', '$$requestingUserId'],
                        },
                        {
                          $eq: ['$following', true],
                        },
                      ],
                    },
                  },
                },
              ],
              as: 'relationship',
            },
          },

          // get blocked relationships involving the owner and the requesting user
          {
            $lookup: {
              from: 'user-relationships',
              let: { ownerId: '$owner' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $or: [
                            {
                              $eq: ['$$ownerId', '$primaryUserId'],
                            },
                            {
                              $eq: ['$$ownerId', '$secondaryUserId'],
                            },
                          ],
                        },
                        { $eq: ['$blocked', true] },
                        {
                          $ne: ['$$ownerId', requestingUserMongoId],
                        },
                      ],
                    },
                  },
                },
              ],
              as: 'blocked_user',
            },
          },

          // filter out posts where the owner is in a blocked relationship with the requesting user
          {
            $match: {
              blocked_user: {
                $eq: [],
              },
            },
          },

          // populate the owner field
          {
            $lookup: {
              from: 'users',
              localField: 'owner',
              foreignField: '_id',
              as: 'owner',
            },
          },
          {
            $addFields: {
              owner: {
                $arrayElemAt: ['$owner', 0],
              },
            },
          },

          // filter out posts from private owners who aren't followed
          {
            $match: {
              $expr: {
                $or: [
                  {
                    $eq: ['$owner.private', false],
                  },
                  {
                    $eq: ['$owner._id', requestingUserMongoId],
                  },
                  {
                    $and: [
                      {
                        $eq: ['$owner.private', true],
                      },
                      {
                        $anyElementTrue: {
                          $map: {
                            input: '$relationship',
                            in: {
                              $and: [
                                {
                                  $eq: ['$$this.secondaryUserId', '$owner._id'],
                                },
                                {
                                  $eq: ['$$this.following', true],
                                },
                              ],
                            },
                          },
                        },
                      },
                    ],
                  },
                ],
              },
            },
          },
          // query liked posts collection for each post
          {
            $lookup: {
              from: 'liked-posts',
              localField: '_id',
              foreignField: 'postId',
              as: 'likedPosts',
            },
          },
          // add a field for the number of likes
          {
            $addFields: {
              numberOfLikes: { $size: '$likedPosts' },
            },
          },
          {
            $limit: 30,
          },
        );
      }

      // execute aggregate query
      const posts = await Post.aggregate(aggregateQuery);

      return posts.map((post: Omit<IPost, 'owner'> & { owner: IUser; numberOfLikes: number }) =>
        this.postMapper.IPostToPopulatedPostResponseDomain(post),
      );
    } catch (err: unknown) {
      Logger.error(
        createLog(
          (err as MongoError).name,
          (err as MongoError).stack as string,
          (err as MongoError).message,
        ),
      );
      throw new Error((err as MongoError).message);
    }
  }

  /**
   * Method to delete a post by id
   * @param {string} postId
   * @returns {Promise<PostReponseDomain>} promise which resolves to the deleted post
   */
  public deletePostById(postId: string): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      Post.findByIdAndDelete(postId)
        .lean()
        .exec()
        .then((post: IPost | any) => {
          if (post == null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${postId}.`, null));
            return reject(ErrorCode.POST_NOT_FOUND);
          }

          return resolve(this.postMapper.IPostToPostResponseDomain(post));
        })
        .catch((err: MongooseError) => {
          // error deleting post
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to delete all liked post document for a post
   * @param {string} postId
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  public deleteAllLikedByPostId(postId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      LikedPost.deleteMany({ postId })
        .exec()
        .then((result: any) => {
          if (result == null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${postId}.`, null));
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(true);
        })
        .catch((err: MongooseError) => {
          // error deleting liked post
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to delete all saved post document for a post
   * @param {string} postId
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  public deleteAllSavedByPostId(postId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      SavedPost.deleteMany({ postId })
        .exec()
        .then((result: any) => {
          if (result == null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${postId}.`, null));
            reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(true);
        })
        .catch((err: MongooseError) => {
          // error deleting liked post
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to delete all reported post document for a post
   * @param {string} postId
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  public deleteAllReportedByPostId(postId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      ReportedPost.deleteMany({ postId })
        .exec()
        .then((result: any) => {
          if (result == null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, `Post ID: ${postId}.`, null));
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(true);
        })
        .catch((err: MongooseError) => {
          // error deleting liked post
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to get all posts by filters, sorted by descending createdAt date
   * @param {Promise<PostRequestDomain[]>} postRequestDomain - the post request domain
   * @returns {Promise<PostResponseDomain[]>} - the post response domain
   */
  public getAllPostsByFilters(
    postRequestDomain: PostTypes.PostRequestDomain,
  ): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      Post.find(postRequestDomain)
        .sort({ createdAt: -1 })
        .lean()
        .exec()
        .then((posts: IPost[] | any) => {
          if (posts === null) {
            Logger.error(
              createLog(
                ErrorCode.POST_NOT_FOUND,
                `postRequestDomain: ${postRequestDomain.toString()}.`,
                null,
              ),
            );
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(
            posts.map((post: IPost) => {
              return this.postMapper.IPostToPostResponseDomain(post);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Post Request Domain: ${postRequestDomain}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Method to get all saved posts by filters, sorted by descending createdAt date,
   * and populate owner with private field
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} requestingId - the requesting user
   * @returns {Promise<PopulatedPostResponseDomain[]>} - the populated post response domain
   */
  public getAllSavedPostsByFiltersAndPopulate(
    postRequestDomain: PostTypes.PostRequestDomain,
    requestingId: string,
  ): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      SavedPost.find({ savedById: requestingId })
        .populate({
          path: 'postId',
          match: postRequestDomain,
          populate: { path: 'owner', select: 'private' },
        })
        .sort({ createdAt: -1 })
        .lean()
        .exec()
        .then((posts: ISavedPost[] | any) => {
          if (posts === null) {
            Logger.error(
              createLog(
                ErrorCode.POST_NOT_FOUND,
                `Requesting ID: ${requestingId} postRequestDomain: ${postRequestDomain.toString()}.`,
                null,
              ),
            );
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(
            posts.map((post: ISavedPost) => {
              return this.postMapper.IPostToPostResponseDomain(post.postId as unknown as IPost);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, `Requesting ID: ${requestingId}`, err.message),
          );
          return resolve([]);
        });
    });
  }

  /**
   * Method to get all liked posts by filters, sorted by descending createdAt date,
   * and populate owner with private field
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} requestingId - the requesting user
   * @returns {Promise<PopulatedPostResponseDomain[]>} - the populated post response domain
   */
  public getAllLikedPostsByFiltersAndPopulate(
    postRequestDomain: PostTypes.PostRequestDomain,
    requestingId: string,
  ): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      LikedPost.find({ likedById: requestingId })
        .populate({
          path: 'postId',
          match: postRequestDomain,
          populate: { path: 'owner', select: 'private' },
        })
        .sort({ createdAt: -1 })
        .lean()
        .exec()
        .then((posts: ILikedPost[] | any) => {
          if (posts === null) {
            Logger.error(
              createLog(
                ErrorCode.POST_NOT_FOUND,
                `Requesting ID: ${requestingId} postRequestDomain: ${postRequestDomain.toString()}.`,
                null,
              ),
            );
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(
            posts.map((post: ILikedPost) => {
              return this.postMapper.IPostToPostResponseDomain(post.postId as unknown as IPost);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(
            createLog(ErrorCode.MONGOOSE_ERROR, `Requesting ID: ${requestingId}`, err.message),
          );
          return resolve([]);
        });
    });
  }

  /**
   * Method to delete all posts by owner
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllPostsByOwner(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      Post.deleteMany({ owner })
        .exec()
        .then((deleteResult: object) => {
          return resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, owner, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to delete all liked posts
   * @param {string} requestingId - the requesting user id
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllLikedPostsByOwner(requestingId: string): Promise<object> {
    return new Promise((resolve, reject) => {
      LikedPost.deleteMany({ likedById: requestingId })
        .exec()
        .then((deleteResult: object) => {
          return resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, requestingId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to delete all saved posts
   * @param {string} requestingId - the requesting owner id
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllSavedPostsByOwner(requestingId: string): Promise<object> {
    return new Promise((resolve, reject) => {
      SavedPost.deleteMany({ savedById: requestingId })
        .exec()
        .then((deleteResult: object) => {
          return resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, requestingId, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to update a post and return
   * @param {string} postId - the post Id
   * @param {updatePostRequestDomain} updatePostRequestDomain - the update post request domain
   * @param {boolean} returnNew - whether to return the new post or not
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public updatePostAndReturn(
    postId: string,
    updatePostRequestDomain: PostTypes.UpdatePostRequestDomain,
    returnNew: boolean,
  ): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      Post.findByIdAndUpdate(postId, updatePostRequestDomain, {
        runValidators: true,
        new: returnNew,
      })
        .lean()
        .exec()
        .then((updatedPost: IPost | unknown) => {
          if (updatedPost === null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, postId, null));
            return reject(ErrorCode.POST_NOT_FOUND);
          }

          return resolve(this.postMapper.IPostToPostResponseDomain(updatedPost as IPost));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${postId}.`, err.message));
          return reject(err);
        });
    });
  }

  /**
   * Method to create a liked post
   * @param {CreateLikedPostRequestDomain} createLikedPostRequestDomain
   * @returns {Promise<LikedPostResponseDomain>} promise which resolves to a liked post response domain object
   */
  public createLikedPost(
    createLikedPostRequestDomain: PostTypes.CreateLikedPostRequestDomain,
  ): Promise<PostTypes.LikedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      LikedPost.findOneAndUpdate(
        createLikedPostRequestDomain,
        { $set: createLikedPostRequestDomain },
        { upsert: true, new: true, runValidators: true },
      )
        .lean()
        .exec()
        .then((likedPostDocument: ILikedPost) => {
          return resolve(this.postMapper.ILikedPostToLikedPostResponseDomain(likedPostDocument));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Liked By ID: ${createLikedPostRequestDomain.likedById}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Method to delete a liked post
   * @param {UnlikePostRequestDomain} unlikePostRequestDomain
   * @returns {Promise<LikedPostResponseDomain>} promise which resolves to a liked post response domain object
   */
  public deleteLikedPost(
    unlikePostRequestDomain: PostTypes.UnlikePostRequestDomain,
  ): Promise<PostTypes.LikedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      LikedPost.findOneAndDelete(unlikePostRequestDomain)
        .lean()
        .exec()
        .then((likedPostDocument: ILikedPost | null) => {
          if (likedPostDocument == null) {
            Logger.error(
              createLog(
                ErrorCode.POST_NOT_FOUND,
                `Post ID: ${unlikePostRequestDomain.postId} Liked By: ${unlikePostRequestDomain.likedById}.`,
                null,
              ),
            );
            return reject(ErrorCode.POST_NOT_FOUND);
          }

          return resolve(
            this.postMapper.ILikedPostToLikedPostResponseDomain(likedPostDocument as ILikedPost),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Post ID: ${unlikePostRequestDomain.postId} Liked By: ${unlikePostRequestDomain.likedById}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Public method to create a saved post
   * @param {CreateSavedPostRequestDomain} createSavedPostRequestDomain
   * @returns {Promise<SavedPostResponseDomain>} promise which resolves to a saved post response domain object
   */
  public createSavedPost(
    createSavedPostRequestDomain: PostTypes.CreateSavedPostRequestDomain,
  ): Promise<PostTypes.SavedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      SavedPost.findOneAndUpdate(
        createSavedPostRequestDomain,
        { $set: createSavedPostRequestDomain },
        { upsert: true, new: true, runValidators: true },
      )
        .lean()
        .exec()
        .then((savedPostDocument: ISavedPost) => {
          return resolve(this.postMapper.ISavedPostToSavedPostResponseDomain(savedPostDocument));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Saved By ID: ${createSavedPostRequestDomain.savedById}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Public method to delete a saved post
   * @param {UnsavePostRequestDomain} unsavePostRequestDomain
   * @returns {Promise<SavedPostResponseDomain>} promise which resolves to a saved post response domain object
   */
  public deleteSavedPost(
    unsavePostRequestDomain: PostTypes.UnsavePostRequestDomain,
  ): Promise<PostTypes.SavedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      SavedPost.findOneAndDelete({
        postId: unsavePostRequestDomain.postId,
        savedById: unsavePostRequestDomain.savedById,
      })
        .lean()
        .exec()
        .then((savedPostDocument: ISavedPost | null) => {
          if (savedPostDocument == null) {
            Logger.error(
              createLog(
                ErrorCode.POST_NOT_FOUND,
                `Post ID: ${unsavePostRequestDomain.postId} Saved By: ${unsavePostRequestDomain.savedById}.`,
                null,
              ),
            );
            return reject(ErrorCode.POST_NOT_FOUND);
          }

          return resolve(
            this.postMapper.ISavedPostToSavedPostResponseDomain(savedPostDocument as ISavedPost),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Post ID: ${unsavePostRequestDomain.postId} Saved By: ${unsavePostRequestDomain.savedById}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Method to create a reported post
   * @param {CreateReportedPostRequestDomain} createReportedPostRequestDomain
   * @returns {Promise<ReportedPostResponseDomain>} promise which resolves to a reported post response domain object
   */
  public createReportedPost(
    createReportedPostRequestDomain: PostTypes.CreateReportedPostRequestDomain,
  ): Promise<PostTypes.ReportedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      ReportedPost.findOneAndUpdate(
        createReportedPostRequestDomain,
        { $set: createReportedPostRequestDomain },
        { upsert: true, new: true, runValidators: true },
      )
        .lean()
        .exec()
        .then((reportedPostDocument: IReportedPost) => {
          return resolve(
            this.postMapper.IReportedPostToReportedPostResponseDomain(reportedPostDocument),
          );
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Reported By ID: ${createReportedPostRequestDomain.reportedById}`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Method to get a post by id from database
   * @param {string} postId - the post id
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public getPostById(postId: string): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      Post.findById(postId)
        .lean()
        .exec()
        .then((post: IPost | unknown) => {
          if (post === null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, postId, null));
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(this.postMapper.IPostToPostResponseDomain(post as IPost));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${postId}.`, err.message));
          return reject(err);
        });
    });
  }
}
