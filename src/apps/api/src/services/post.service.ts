import { HydratedDocument, MongooseError } from 'mongoose';
import { PostMapper } from '../mappers/post.mapper';
import { UserMapper } from '../mappers/user.mapper';
import { ILikedPost, LikedPost } from '../models/likedPost.model';
import { IPost, Post } from '../models/post.model';
import { IReportedPost, ReportedPost } from '../models/reportedPost.model';
import { ISavedPost, SavedPost } from '../models/savedPost.model';
import PostRepository from '../repository/post.repository';
import UserRepository from '../repository/user.repository';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import UserService from './user.service';

export class PostService {
  postMapper: PostMapper;
  userService: UserService | undefined;
  userRepository: UserRepository;
  postRepository: PostRepository;

  constructor(postmapper: PostMapper, userService?: UserService) {
    this.postMapper = postmapper;
    this.userService = userService;
    this.userRepository = new UserRepository(new UserMapper());
    this.postRepository = new PostRepository(this.postMapper);
  }

  /**
   * Private method to delete a post by id
   * @param {string} postId
   * @returns {Promise<PostReponseDomain>} promise which resolves to the deleted post
   */
  private deletePostById(postId: string): Promise<PostTypes.PostResponseDomain> {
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
   * Private method to delete all liked post document for a post
   * @param {string} postId
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  private deleteAllLikedByPostId(postId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      LikedPost.deleteMany({ postId: postId })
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
   * Private method to delete all saved post document for a post
   * @param {string} postId
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  private deleteAllSavedByPostId(postId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      SavedPost.deleteMany({ postId: postId })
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
   * Private method to delete all reported post document for a post
   * @param {string} postId
   * @returns {Promise<boolean>} promise which resolves to true if successful
   */
  private deleteAllReportedByPostId(postId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      ReportedPost.deleteMany({ postId: postId })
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
   * Private method to get all posts by filters, sorted by descending createdAt date
   * @param {Promise<PostRequestDomain[]>} postRequestDomain - the post request domain
   * @returns {Promise<PostResponseDomain[]>} - the post response domain
   */
  private getAllPostsByFiltersFromDatabase(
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
   * Private method to get all posts by filters, sorted by descending createdAt date, and populate owner with private field
   * @param {Promise<PostRequestDomain[]>} postRequestDomain - the post request domain
   * @returns {Promise<PopulatedPostResponseDomain[]>} - the populated post response domain
   */
  /*
  private getAllPostsByFiltersFromDatabaseAndPopulate(
    postRequestDomain: PostTypes.PostRequestDomain,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      Post.find(postRequestDomain)
        .sort({ createdAt: -1 })
        .populate('owner', 'private')
        .lean()
        .exec()
        .then((posts: IPost[] | any) => {
          if (posts === null) {
            Logger.error(
              createLog(
                ErrorCode.POST_NOT_FOUND,
                `Post Request Domain: ${postRequestDomain}`,
                null,
              ),
            );
            return reject(ErrorCode.POST_NOT_FOUND);
          }
          return resolve(
            posts.map((post: IPost) => {
              return this.postMapper.IPostToPopulatedPostResponseDomain(post);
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
          return resolve([]);
        });
    });
  }
*/

  /**
   * Private method to get all saved posts by filters, sorted by descending createdAt date, and populate owner with private field
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} requestingId - the requesting user
   * @returns {Promise<PopulatedPostResponseDomain[]>} - the populated post response domain
   */
  private getAllSavedPostsByFiltersFromDatabaseAndPopulate(
    postRequestDomain: PostTypes.PostRequestDomain,
    requestingId: string,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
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
              return this.postMapper.IPostToPopulatedPostResponseDomain(
                post.postId as unknown as IPost,
              );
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
   * Private method to get all liked posts by filters, sorted by descending createdAt date, and populate owner with private field
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} requestingId - the requesting user
   * @returns {Promise<PopulatedPostResponseDomain[]>} - the populated post response domain
   */
  private getAllLikedPostsByFiltersFromDatabaseAndPopulate(
    postRequestDomain: PostTypes.PostRequestDomain,
    requestingId: string,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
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
              return this.postMapper.IPostToPopulatedPostResponseDomain(
                post.postId as unknown as IPost,
              );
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
   * Private method to delete all posts by owner
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllPostsByOwnerFromDatabase(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      Post.deleteMany({ owner: owner })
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
   * Private method to delete all liked posts
   * @param {string} requestingId - the requesting user id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllLikedPostsByOwnerFromDatabase(requestingId: string): Promise<object> {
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
   * Private method to delete all saved posts
   * @param {string} requestingId - the requesting owner id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllSavedPostsByOwnerFromDatabase(requestingId: string): Promise<object> {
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
   * Private method to update a post and return
   * @param {string} postId - the post Id
   * @param {updatePostRequestDomain} updatePostRequestDomain - the update post request domain
   * @param {boolean} returnNew - whether to return the new post or not
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  private updatePostAndReturn(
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
   * Private method to create a liked post
   * @param {CreateLikedPostRequestDomain} createLikedPostRequestDomain
   * @returns {Promise<LikedPostResponseDomain>} promise which resolves to a liked post response domain object
   */
  private createLikedPostInDatabase(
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
   * Private method to delete a liked post
   * @param {UnlikePostRequestDomain} unlikePostRequestDomain
   * @returns {Promise<LikedPostResponseDomain>} promise which resolves to a liked post response domain object
   */
  private deleteLikedPostInDatabase(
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
   * Private method to create a saved post
   * @param {CreateSavedPostRequestDomain} createSavedPostRequestDomain
   * @returns {Promise<SavedPostResponseDomain>} promise which resolves to a saved post response domain object
   */
  private createSavedPostInDatabase(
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
   * Private method to delete a saved post
   * @param {UnsavePostRequestDomain} unsavePostRequestDomain
   * @returns {Promise<SavedPostResponseDomain>} promise which resolves to a saved post response domain object
   */
  private deleteSavedPostInDatabase(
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
   * Private method to create a reported post
   * @param {CreateReportedPostRequestDomain} createReportedPostRequestDomain
   * @returns {Promise<ReportedPostResponseDomain>} promise which resolves to a reported post response domain object
   */
  private createReportedPostInDatabase(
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
   * Private method to get a post by id from database
   * @param {string} postId - the post id
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  private getPostByIdFromDatabase(postId: string): Promise<PostTypes.PostResponseDomain> {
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

  /**
   * Function to get a single post by id
   * @param {string} postId - the post id
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public getPostById(postId: string): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      this.getPostByIdFromDatabase(postId)
        .then((post: PostTypes.PostResponseDomain) => {
          return resolve(post);
        })
        .catch((err: MongooseError | string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to get all posts by filters, sorted by descending createdAt date
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @returns {Promise<PostResponseDomain[]>} - the post response domain
   */
  public getAllPosts(
    postRequestDomain: PostTypes.PostRequestDomain,
  ): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      this.getAllPostsByFiltersFromDatabase(postRequestDomain)
        .then((posts: PostTypes.PostResponseDomain[]) => {
          return resolve(posts);
        })
        .catch((err: MongooseError | string) => {
          // error retrieving the posts
          return reject(err);
        });
    });
  }

  /**
   * Function to create a post
   * @param {CreatePostRequestDomain} createPostRequestDomain - the create post request domain
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public createPost(
    createPostRequestDomain: PostTypes.CreatePostRequestDomain,
  ): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      const newPost: HydratedDocument<IPost> = new Post(createPostRequestDomain);
      newPost
        .save()
        .then((post: IPost) => {
          return resolve(this.postMapper.IPostToPostResponseDomain(post));
        })
        .catch((err: MongooseError) => {
          // error creating post
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Post Owner ID: ${createPostRequestDomain.owner}`,
              err.message,
            ),
          );
          return reject(err.name);
        });
    });
  }

  /**
   * Function to update a post
   * @param {string} postId - the post Id
   * @param {UpdatePostRequestDomain} updatePostRequestDomain - the update post request domain
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public updatePost(
    postId: string,
    updatePostRequestDomain: PostTypes.UpdatePostRequestDomain,
  ): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      this.updatePostAndReturn(postId, updatePostRequestDomain, true)
        .then((post: PostTypes.PostResponseDomain) => {
          return resolve(post);
        })
        .catch((err: MongooseError | string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to asynchronously delete all posts, liked post documents, and saved post documents by owner
   * @param {string} owner - the owner of the posts
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllPostsByOwner(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      Promise.all([
        this.deleteAllPostsByOwnerFromDatabase(owner),
        this.deleteAllLikedPostsByOwnerFromDatabase(owner),
        this.deleteAllSavedPostsByOwnerFromDatabase(owner),
      ])
        .then((deleteResults: object[]) => {
          return resolve(deleteResults);
        })
        .catch((err: MongooseError) => {
          // error deleting the posts
          return reject(err.name);
        });
    });
  }

  /**
   * Function to get all posts by filters
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} userId - the requesting user id
   * @returns {Promise<PopulatedPostResponseDomain>} - an array of post response domains
   */
  public getAllPostsByFilters(
    postRequestDomain: PostTypes.PostRequestDomain,
    userId: string,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      /*
      if (this.userService == undefined) return reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PopulatedPostResponseDomain[]> =
        this.getAllPostsByFiltersFromDatabaseAndPopulate(postRequestDomain);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userRepository.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then(
          (
            results: [
              PostTypes.PopulatedPostResponseDomain[],
              UserTypes.UserRelationshipResponseDomain[],
            ],
          ) => {
            const populatedPostsResponseDomain: PostTypes.PopulatedPostResponseDomain[] =
              results[0].filter((post: PostTypes.PopulatedPostResponseDomain) => {
                // only return posts where the owner hasn't blocked the requesting user
                // or the requesting user hasn't blocked the owner
                // TODO: filter out posts from private users who aren't followed
                // TODO: allow posts from friends of friends when that privacy selection is used on a post
                if (post.owner._id === userId) return true;
                const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined =
                  results[1].find(
                    (userRelationship: UserTypes.UserRelationshipResponseDomain) =>
                      (userRelationship.primaryUserId === post.owner._id ||
                        userRelationship.secondaryUserId === post.owner._id) &&
                      userRelationship.blocked === true,
                  );
                return userRelationship ? false : true;
              });
            return resolve(populatedPostsResponseDomain);
          },
        )
        .catch((err: MongooseError) => {
          // error retrieving the posts or user relationships
          return reject(err.name);
        });
*/
      this.postRepository
        .searchPosts(postRequestDomain, userId)
        .then((posts: PostTypes.PopulatedPostResponseDomain[]) => {
          return resolve(posts);
        })
        .catch((err: MongooseError) => {
          return reject(err.message);
        });
    });
  }

  /**
   * Function to get all liked posts by filters
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} userId - the requesting user id
   * @returns {Promise<PopulatedPostResponseDomain>} - an array of post response domains
   */
  public getAllLikedPostsByFilters(
    postRequestDomain: PostTypes.PostRequestDomain,
    userId: string,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PopulatedPostResponseDomain[]> =
        this.getAllLikedPostsByFiltersFromDatabaseAndPopulate(postRequestDomain, userId);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userRepository.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then(
          (
            results: [
              PostTypes.PopulatedPostResponseDomain[],
              UserTypes.UserRelationshipResponseDomain[],
            ],
          ) => {
            const populatedPostsResponseDomain: PostTypes.PopulatedPostResponseDomain[] =
              results[0].filter((post: PostTypes.PopulatedPostResponseDomain) => {
                // only return posts where the owner hasn't blocked the requesting user
                // or the requesting user hasn't blocked the owner
                // TODO: filter out posts from private users who aren't followed
                // TODO: allow posts from friends of friends when that privacy selection is used on a post
                if (post.owner._id === userId) return true;
                const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined =
                  results[1].find(
                    (userRelationship: UserTypes.UserRelationshipResponseDomain) =>
                      (userRelationship.primaryUserId === post.owner._id ||
                        userRelationship.secondaryUserId === post.owner._id) &&
                      userRelationship.blocked === true,
                  );
                return userRelationship ? false : true;
              });
            return resolve(populatedPostsResponseDomain);
          },
        )
        .catch((err: MongooseError) => {
          // error retrieving the posts or user relationships
          return reject(err.name);
        });
    });
  }

  /**
   * Function to get all saved posts by filters
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @param {string} userId - the requesting user id
   * @returns {Promise<PopulatedPostResponseDomain>} - an array of post response domains
   */
  public getAllSavedPostsByFilters(
    postRequestDomain: PostTypes.PostRequestDomain,
    userId: string,
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PopulatedPostResponseDomain[]> =
        this.getAllSavedPostsByFiltersFromDatabaseAndPopulate(postRequestDomain, userId);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userRepository.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then(
          (
            results: [
              PostTypes.PopulatedPostResponseDomain[],
              UserTypes.UserRelationshipResponseDomain[],
            ],
          ) => {
            const populatedPostsResponseDomain: PostTypes.PopulatedPostResponseDomain[] =
              results[0].filter((post: PostTypes.PopulatedPostResponseDomain) => {
                // only return posts where the owner hasn't blocked the requesting user
                // or the requesting user hasn't blocked the owner
                // TODO: filter out posts from private users who aren't followed
                // TODO: allow posts from friends of friends when that privacy selection is used on a post
                if (post.owner._id === userId) return true;
                const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined =
                  results[1].find(
                    (userRelationship: UserTypes.UserRelationshipResponseDomain) =>
                      (userRelationship.primaryUserId === post.owner._id ||
                        userRelationship.secondaryUserId === post.owner._id) &&
                      userRelationship.blocked === true,
                  );
                return userRelationship ? false : true;
              });
            return resolve(populatedPostsResponseDomain);
          },
        )
        .catch((err: MongooseError) => {
          // error retrieving the posts or user relationships
          return reject(err.name);
        });
    });
  }

  /**
   * Function to like a post
   * @param {CreateLikedPostRequestDomain} createLikedPostRequestDomain
   * @param {PostResponseDomain} postResponseDomain
   * @returns {Promise<LikedPostResponseDomain>} - the newly created liked post document
   */
  public likePost(
    createLikedPostRequestDomain: PostTypes.CreateLikedPostRequestDomain,
    postResponseDomain: PostTypes.PostResponseDomain,
  ): Promise<PostTypes.LikedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      this.userService!.checkBlockedOrPrivateUser(
        createLikedPostRequestDomain.likedById,
        postResponseDomain.owner,
      )
        .then((userRelationshipExists: boolean) => {
          if (userRelationshipExists) {
            return reject(`${ErrorCode.BLOCKED_USER} or ${ErrorCode.USER_PRIVATE}`);
          }

          // create liked post document
          this.createLikedPostInDatabase(createLikedPostRequestDomain).then(
            (likedPostResponseDomain: PostTypes.LikedPostResponseDomain) => {
              return resolve(likedPostResponseDomain);
            },
          );
        })
        .catch((err: MongooseError) => {
          return reject(err.name);
        });
    });
  }

  /**
   * Function to unlike a post
   * @param {UnlikePostRequestDomain} unlikePostRequestDomain
   * @returns {Promise<LikedPostResponseDomain>} - the newly deleted liked post document
   */
  public unlikePost(
    unlikePostRequestDomain: PostTypes.UnlikePostRequestDomain,
  ): Promise<PostTypes.LikedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      this.deleteLikedPostInDatabase(unlikePostRequestDomain)
        .then((likedPostResponseDomain: PostTypes.LikedPostResponseDomain) => {
          return resolve(likedPostResponseDomain);
        })
        .catch((err: MongooseError | string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to save a post
   * @param {CreateSavedPostDomain} createSavedPostDomain
   * @param {PostResponseDomain} postResponseDomain
   * @returns {Promise<SavedPostResponseDomain>} - the newly created saved post document
   */
  public savePost(
    createSavedPostDomain: PostTypes.CreateSavedPostRequestDomain,
    postResponseDomain: PostTypes.PostResponseDomain,
  ): Promise<PostTypes.SavedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      this.userService!.checkBlockedOrPrivateUser(
        createSavedPostDomain.savedById,
        postResponseDomain.owner,
      )
        .then((userRelationshipExists: boolean) => {
          if (userRelationshipExists) {
            reject(`${ErrorCode.BLOCKED_USER} or ${ErrorCode.USER_PRIVATE}`);
          }

          // create liked post document
          this.createSavedPostInDatabase(createSavedPostDomain).then(
            (savedPostResponseDomain: PostTypes.SavedPostResponseDomain) => {
              resolve(savedPostResponseDomain);
            },
          );
        })
        .catch((err: MongooseError) => {
          reject(err.name);
        });
    });
  }

  /**
   * Function to unsave a post
   * @param {UnsavePostRequestDomain} unsavePostRequestDomain
   * @returns {Promise<SavedPostResponseDomain>} - the newly deleted saved post document
   */
  public unsavePost(
    unsavePostRequestDomain: PostTypes.UnsavePostRequestDomain,
  ): Promise<PostTypes.SavedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      this.deleteSavedPostInDatabase(unsavePostRequestDomain)
        .then((savedPostResponseDomain: PostTypes.SavedPostResponseDomain) => {
          resolve(savedPostResponseDomain);
        })
        .catch((err: MongooseError | string) => {
          reject(err);
        });
    });
  }

  /**
   * Function to report a post
   * @param {CreateReportedPostRequestDomain} createReportedPostRequestDomain
   * @param {PostResponseDomain} postResponseDomain
   * @returns {Promise<ReportPostResponseDomain>} - the newly created repor post document
   */
  public reportPost(
    createReportedPostRequestDomain: PostTypes.CreateReportedPostRequestDomain,
    postResponseDomain: PostTypes.PostResponseDomain,
  ): Promise<PostTypes.ReportedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      this.userService!.checkBlockedOrPrivateUser(
        createReportedPostRequestDomain.reportedById,
        postResponseDomain.owner,
      )
        .then((userRelationshipExists: boolean) => {
          if (userRelationshipExists) {
            reject(`${ErrorCode.BLOCKED_USER} or ${ErrorCode.USER_PRIVATE}`);
          }

          // create reported post document
          this.createReportedPostInDatabase(createReportedPostRequestDomain).then(
            (reportedPostResponseDomain: PostTypes.ReportedPostResponseDomain) => {
              resolve(reportedPostResponseDomain);
            },
          );
        })
        .catch((err: MongooseError) => {
          reject(err);
        });
    });
  }

  /**
   * Function to generate a user's feed based on location
   * @param {string} requestingUserId
   * @param {[number, number]} location
   * @returns {PostResponseDomain[]} array of post documents
   */
  public generateFeed(
    requestingUserId: string,
    location: [number, number],
  ): Promise<PostTypes.PopulatedPostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      this.postRepository
        .generateFeed(requestingUserId, location)
        .then((posts: PostTypes.PopulatedPostResponseDomain[]) => {
          return resolve(posts);
        })
        .catch((err: MongooseError) => {
          return reject(err.message);
        });
    });
  }

  /**
   * Function to delete a post
   * @param {string} postId
   * @returns {Promise<DeletedPostResponseDomain>} - the deleted post document
   */
  public deletePost(postId: string): Promise<PostTypes.DeletedPostResponseDomain> {
    return new Promise((resolve, reject) => {
      // TODO: once comments are implemented, delete all comments, liked comments, reported comment, comment replies, liked comment replies, and reported comment replies
      // asynchronously delete post, likes, saves, and reports
      Promise.all([
        this.deletePostById(postId),
        this.deleteAllLikedByPostId(postId),
        this.deleteAllSavedByPostId(postId),
        this.deleteAllReportedByPostId(postId),
      ])
        .then((values: [PostTypes.PostResponseDomain, boolean, boolean, boolean]) => {
          resolve({
            deletedPost: values[0],
            deletedAllLiked: values[1],
            deletedAllSaved: values[2],
            deletedAllReported: values[3],
          });
        })
        .catch((err: MongooseError | string) => {
          reject(err);
        });
    });
  }
}
