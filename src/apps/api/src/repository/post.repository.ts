import { MongoError, ObjectId } from 'mongodb';
import { PostMapper } from '../mappers/post.mapper';
import { IPost } from '../models/post.model';
import { createLog, Logger } from '../utils/logger';

export default class PostRepository {
  postMapper: PostMapper;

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
      const MongoService = require('../services/mongo.service');
      const requestingUserMongoId = new ObjectId(requestingUserId);

      const posts = await MongoService.Posts.aggregate([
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

      return posts.map((post: IPost) => this.postMapper.IPostToPopulatedPostResponseDomain(post));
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
