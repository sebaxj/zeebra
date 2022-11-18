import { HydratedDocument, MongooseError, Types } from 'mongoose';
import { PostMapper } from '../mappers/post.mapper';
import { ILikedPost, LikedPost } from '../models/likedPost.model';
import { IPost, Post } from '../models/post.model';
import { ISavedPost, SavedPost } from '../models/savedPost.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import { UserService } from './user.service';

export class PostService {
  postMapper: PostMapper;
  userService: UserService | undefined;

  constructor(postmapper: PostMapper, userService?: UserService) {
    this.postMapper = postmapper;
    this.userService = userService;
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
              createLog(ErrorCode.POST_NOT_FOUND, `postRequestDomain: ${postRequestDomain.toString()}.`, null),
            );
            reject(ErrorCode.POST_NOT_FOUND);
          }
          resolve(
            posts.map((post: IPost) => {
              return this.postMapper.IPostToPostResponseDomain(post);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postRequestDomain.toString(), err.message));
          reject(err);
        });
    });
  }

  /**
   * Private method to get all posts by filters, sorted by descending createdAt date, and populate owner with private field
   * @param {Promise<PostRequestDomain[]>} postRequestDomain - the post request domain
   * @returns {Promise<PopulatedPostResponseDomain[]>} - the populated post response domain
   */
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
              createLog(ErrorCode.POST_NOT_FOUND, `postRequestDomain: ${postRequestDomain.toString()}.`, null),
            );
            reject(ErrorCode.POST_NOT_FOUND);
          }
          resolve(
            posts.map((post: IPost) => {
              return this.postMapper.IPostToPopulatedPostResponseDomain(post);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postRequestDomain.toString(), err.message));
          reject(err);
        });
    });
  }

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
        .populate({ path: 'postId', match: postRequestDomain })
        .populate('owner', 'private')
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
            reject(ErrorCode.POST_NOT_FOUND);
          }
          resolve(
            posts.map((post: ISavedPost) => {
              return this.postMapper.IPostToPopulatedPostResponseDomain(post.postId as unknown as IPost);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postRequestDomain.toString(), err.message));
          reject(err);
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
        .populate({ path: 'postId', match: postRequestDomain })
        .populate('owner', 'private')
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
            reject(ErrorCode.POST_NOT_FOUND);
          }
          resolve(
            posts.map((post: ILikedPost) => {
              return this.postMapper.IPostToPopulatedPostResponseDomain(post.postId as unknown as IPost);
            }),
          );
        })
        .catch((err: MongooseError) => {
          // error retrieving posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, postRequestDomain.toString(), err.message));
          reject(err);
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
          resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, owner, err.message));
          reject(err);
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
          resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, requestingId, err.message));
          reject(err);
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
          resolve(deleteResult);
        })
        .catch((err: MongooseError) => {
          // error deleting posts
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, requestingId, err.message));
          reject(err);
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
      Post.findByIdAndUpdate(postId, updatePostRequestDomain, { runValidators: true, new: returnNew })
        .lean()
        .exec()
        .then((updatedPost: IPost | unknown) => {
          if (updatedPost === null) {
            Logger.error(createLog(ErrorCode.POST_NOT_FOUND, postId, null));
            reject(ErrorCode.POST_NOT_FOUND);
          }

          resolve(this.postMapper.IPostToPostResponseDomain(updatedPost as IPost));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${postId}.`, err));
          reject(err);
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
            reject(ErrorCode.POST_NOT_FOUND);
          }
          resolve(this.postMapper.IPostToPostResponseDomain(post as IPost));
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, `Post ID: ${postId}.`, err));
          reject(err);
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
          resolve(post);
        })
        .catch((err: MongooseError | string) => {
          reject(err);
        });
    });
  }

  /**
   * Function to get all posts by filters, sorted by descending createdAt date
   * @param {PostRequestDomain} postRequestDomain - the post request domain
   * @returns {Promise<PostResponseDomain[]>} - the post response domain
   */
  public getAllPosts(postRequestDomain: PostTypes.PostRequestDomain): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      this.getAllPostsByFiltersFromDatabase(postRequestDomain)
        .then((posts: PostTypes.PostResponseDomain[]) => {
          resolve(posts);
        })
        .catch((err: MongooseError | string) => {
          // error retrieving the posts
          reject(err);
        });
    });
  }

  /**
   * Function to create a post
   * @param {CreatePostRequestDomain} createPostRequestDomain - the create post request domain
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public createPost(createPostRequestDomain: PostTypes.CreatePostRequestDomain): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      const newPost: HydratedDocument<IPost> = new Post(createPostRequestDomain);
      newPost
        .save()
        .then((post: IPost) => {
          resolve(this.postMapper.IPostToPostResponseDomain(post));
        })
        .catch((err: MongooseError) => {
          // error creating post
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, createPostRequestDomain.toString(), err.message));
          reject(err);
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
          resolve(post);
        })
        .catch((err: MongooseError | string) => {
          reject(err);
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
          resolve(deleteResults);
        })
        .catch((err: MongooseError) => {
          // error deleting the posts
          reject(err);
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
      if (this.userService == undefined) reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PopulatedPostResponseDomain[]> =
        this.getAllPostsByFiltersFromDatabaseAndPopulate(postRequestDomain);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userService!.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then((results: [PostTypes.PopulatedPostResponseDomain[], UserTypes.UserRelationshipResponseDomain[]]) => {
          const populatedPostsResponseDomain: PostTypes.PopulatedPostResponseDomain[] = results[0].filter(
            (post: PostTypes.PopulatedPostResponseDomain) => {
              // only return posts where the owner hasn't blocked the requesting user
              // or the requesting user hasn't blocked the owner
              // TODO: filter out posts from private users who aren't followed
              // TODO: allow posts from friends of friends when that privacy selection is used on a post
              if (post.owner._id === userId) return true;
              const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined = results[1].find(
                (userRelationship: UserTypes.UserRelationshipResponseDomain) =>
                  (userRelationship.primaryUserId === post.owner._id ||
                    userRelationship.secondaryUserId === post.owner._id) &&
                  userRelationship.blocked === true,
              );
              return userRelationship ? false : true;
            },
          );
          resolve(populatedPostsResponseDomain);
        })
        .catch((err: MongooseError) => {
          // error retrieving the posts or user relationships
          reject(err);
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
      if (this.userService == undefined) reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PopulatedPostResponseDomain[]> =
        this.getAllLikedPostsByFiltersFromDatabaseAndPopulate(postRequestDomain, userId);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userService!.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then((results: [PostTypes.PopulatedPostResponseDomain[], UserTypes.UserRelationshipResponseDomain[]]) => {
          const populatedPostsResponseDomain: PostTypes.PopulatedPostResponseDomain[] = results[0].filter(
            (post: PostTypes.PopulatedPostResponseDomain) => {
              // only return posts where the owner hasn't blocked the requesting user
              // or the requesting user hasn't blocked the owner
              // TODO: filter out posts from private users who aren't followed
              // TODO: allow posts from friends of friends when that privacy selection is used on a post
              if (post.owner._id === userId) return true;
              const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined = results[1].find(
                (userRelationship: UserTypes.UserRelationshipResponseDomain) =>
                  (userRelationship.primaryUserId === post.owner._id ||
                    userRelationship.secondaryUserId === post.owner._id) &&
                  userRelationship.blocked === true,
              );
              return userRelationship ? false : true;
            },
          );
          resolve(populatedPostsResponseDomain);
        })
        .catch((err: MongooseError) => {
          // error retrieving the posts or user relationships
          reject(err);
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
      if (this.userService == undefined) reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PopulatedPostResponseDomain[]> =
        this.getAllSavedPostsByFiltersFromDatabaseAndPopulate(postRequestDomain, userId);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userService!.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then((results: [PostTypes.PopulatedPostResponseDomain[], UserTypes.UserRelationshipResponseDomain[]]) => {
          const populatedPostsResponseDomain: PostTypes.PopulatedPostResponseDomain[] = results[0].filter(
            (post: PostTypes.PopulatedPostResponseDomain) => {
              // only return posts where the owner hasn't blocked the requesting user
              // or the requesting user hasn't blocked the owner
              // TODO: filter out posts from private users who aren't followed
              // TODO: allow posts from friends of friends when that privacy selection is used on a post
              if (post.owner._id === userId) return true;
              const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined = results[1].find(
                (userRelationship: UserTypes.UserRelationshipResponseDomain) =>
                  (userRelationship.primaryUserId === post.owner._id ||
                    userRelationship.secondaryUserId === post.owner._id) &&
                  userRelationship.blocked === true,
              );
              return userRelationship ? false : true;
            },
          );
          resolve(populatedPostsResponseDomain);
        })
        .catch((err: MongooseError) => {
          // error retrieving the posts or user relationships
          reject(err);
        });
    });
  }

  /**
   * Function to like a post
   * @param {CreateLikedPostDomain} createLikedPostDomain
   * @returns {Promise<LikedPostResponseDomain>} - the newly created liked post document
   */
  public likePost(createLikedPostDomain: PostTypes.CreateLikedPostDomain): Promise<PostTypes.LikedPostResponseDomain> {
    return new Promise((resolve, reject) => {});
  }

  /**
   * Function to unlike a post
   * @param {UnlikePostRequestDomain} unlikePostRequestDomain
   * @returns {Promise<LikedPostResponseDomain>} - the newly deleted liked post document
   */
  public unlikePost(
    unlikePostRequestDomain: PostTypes.UnlikePostRequestDomain,
  ): Promise<PostTypes.LikedPostResponseDomain> {
    return new Promise((resolve, reject) => {});
  }

  /**
   * Function to save a post
   * @param {CreateSavedPostDomain} createSavedPostDomain
   * @returns {Promise<SavedPostResponseDomain>} - the newly created saved post document
   */
  public savePost(createSavedPostDomain: PostTypes.CreateSavedPostDomain): Promise<PostTypes.SavedPostResponseDomain> {
    return new Promise((resolve, reject) => {});
  }

  /**
   * Function to unsave a post
   * @param {UnsavePostRequestDomain} unsavePostRequestDomain
   * @returns {Promise<SavedPostResponseDomain>} - the newly deleted saved post document
   */
  public unsavePost(
    unsavePostRequestDomain: PostTypes.UnsavePostRequestDomain,
  ): Promise<PostTypes.SavedPostResponseDomain> {
    return new Promise((resolve, reject) => {});
  }

  /**
   * Function to report a post
   * @param {ReportPostRequestDomain} reportPostRequestDomain
   * @returns {Promise<ReportPostResponseDomain>} - the newly created repor post document
   */
  public reportPost(
    reportPostRequestDomain: PostTypes.ReportPostRequestDomain,
  ): Promise<PostTypes.ReportPostResponseDomain> {
    return new Promise((resolve, reject) => {});
  }

  /**
   * Function to delete a post
   * @param {DeletePostRequestDomain} deletePostRequestDomain
   * @returns {Promise<DeletePostResponseDomain>} - the deleted post document
   */
  public deletePost(
    deletePostRequestDomain: PostTypes.DeletePostRequestDomain,
  ): Promise<PostTypes.DeletePostResponseDomain> {
    return new Promise((resolve, reject) => {});
  }
}
