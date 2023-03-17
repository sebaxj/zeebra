import { MongoError, ObjectId } from 'mongodb';
import { PostMapper } from '../mappers/post.mapper';
import { IPost } from '../models/post.model';
import { IUser } from '../models/user.model';
import { createLog, Logger } from '../utils/logger';

export default class PostRepository {
  postMapper: PostMapper;
  MongoService = require('../services/mongo.service');

  constructor(postMapper: PostMapper) {
    this.postMapper = postMapper;
  }

  /**
   * Function to generate a user's feed based on location
   * @param {string} requestingUserId
   * @param {[number, number]} location
   * @returns {PopulatedPostResponseDomain[]} array of post documents
   */
  public async generateFeed(
    requestingUserId: string,
    location: [number, number],
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    try {
      const requestingUserMongoId = new ObjectId(requestingUserId);

      const posts = await this.MongoService.Posts.aggregate([
        // query for posts within 50 miles of user's location
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: location,
            },
            distanceField: 'distance',
            maxDistance: 80000,
            spherical: true,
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
        {
          $sort: {
            createdAt: -1,
          },
        },
        {
          $limit: 20,
        },
      ]).toArray();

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
      const aggregateQuery: object[] = [];

      // build query
      if (postRequestDomain.coordinates) {
        aggregateQuery.push(
          // query for posts within 50 miles of user's location
          {
            $geoNear: {
              near: {
                type: 'Point',
                coordinates: postRequestDomain.coordinates.map((coordinate) => Number(coordinate)),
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
      const posts = await this.MongoService.Posts.aggregate(aggregateQuery).toArray();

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
}
