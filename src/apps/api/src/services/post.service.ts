import { HydratedDocument, MongooseError } from 'mongoose';
import { PostMapper } from '../mappers/post.mapper';
import { UserMapper } from '../mappers/user.mapper';
import { IPost, Post } from '../models/post.model';
import PostRepository from '../repository/post.repository';
import UserRepository from '../repository/user.repository';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import UserService from './user.service';

export default class PostService {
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
   * Function to get a single post by id
   * @param {string} postId - the post id
   * @returns {Promise<PostResponseDomain>} - the post response domain
   */
  public getPostById(postId: string): Promise<PostTypes.PostResponseDomain> {
    return new Promise((resolve, reject) => {
      this.postRepository
        .getPostById(postId)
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
      this.postRepository
        .getAllPostsByFilters(postRequestDomain)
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
      this.postRepository
        .updatePostAndReturn(postId, updatePostRequestDomain, true)
        .then((post: PostTypes.PostResponseDomain) => {
          return resolve(post);
        })
        .catch((err: MongooseError | string) => {
          return reject(err);
        });
    });
  }

  /**
   * Function to asynchronously delete all posts, liked post documents,
   * and saved post documents by owner
   * @param {string} owner - the owner of the posts
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllPostsByOwner(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      Promise.all([
        this.postRepository.deleteAllPostsByOwner(owner),
        this.postRepository.deleteAllLikedPostsByOwner(owner),
        this.postRepository.deleteAllSavedPostsByOwner(owner),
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
  ): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PostResponseDomain[]> =
        this.postRepository.getAllLikedPostsByFiltersAndPopulate(postRequestDomain, userId);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userRepository.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then(
          (
            results: [PostTypes.PostResponseDomain[], UserTypes.UserRelationshipResponseDomain[]],
          ) => {
            const populatedPostsResponseDomain: PostTypes.PostResponseDomain[] = results[0].filter(
              (post: PostTypes.PostResponseDomain) => {
                // only return posts where the owner hasn't blocked the requesting user
                // or the requesting user hasn't blocked the owner
                // TODO: filter out posts from private users who aren't followed
                // TODO: allow posts from friends of friends when that privacy selection is used on a post
                if (post.owner === userId) return true;
                const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined =
                  results[1].find(
                    (relationship: UserTypes.UserRelationshipResponseDomain) =>
                      (relationship.primaryUserId === post.owner ||
                        relationship.secondaryUserId === post.owner) &&
                      relationship.blocked === true,
                  );
                return userRelationship;
              },
            );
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
  ): Promise<PostTypes.PostResponseDomain[]> {
    return new Promise((resolve, reject) => {
      if (this.userService == undefined) return reject('userService is undefined');
      const postResponseDomains: Promise<PostTypes.PostResponseDomain[]> =
        this.postRepository.getAllSavedPostsByFiltersAndPopulate(postRequestDomain, userId);
      const userRelationshipDomains: Promise<UserTypes.UserRelationshipResponseDomain[]> =
        this.userRepository.getAllUserRelationshipsForSingleUserFromDatabase(userId);
      Promise.all([postResponseDomains, userRelationshipDomains])
        .then(
          (
            results: [PostTypes.PostResponseDomain[], UserTypes.UserRelationshipResponseDomain[]],
          ) => {
            const populatedPostsResponseDomain: PostTypes.PostResponseDomain[] = results[0].filter(
              (post: PostTypes.PostResponseDomain) => {
                // only return posts where the owner hasn't blocked the requesting user
                // or the requesting user hasn't blocked the owner
                // TODO: filter out posts from private users who aren't followed
                // TODO: allow posts from friends of friends when that privacy selection is used on a post
                if (post.owner === userId) return true;
                const userRelationship: UserTypes.UserRelationshipResponseDomain | undefined =
                  results[1].find(
                    (relationship: UserTypes.UserRelationshipResponseDomain) =>
                      (relationship.primaryUserId === post.owner ||
                        relationship.secondaryUserId === post.owner) &&
                      relationship.blocked === true,
                  );
                return userRelationship;
              },
            );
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
          this.postRepository
            .createLikedPost(createLikedPostRequestDomain)
            .then((likedPostResponseDomain: PostTypes.LikedPostResponseDomain) => {
              return resolve(likedPostResponseDomain);
            });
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
      this.postRepository
        .deleteLikedPost(unlikePostRequestDomain)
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
          this.postRepository
            .createSavedPost(createSavedPostDomain)
            .then((savedPostResponseDomain: PostTypes.SavedPostResponseDomain) => {
              resolve(savedPostResponseDomain);
            });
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
      this.postRepository
        .deleteSavedPost(unsavePostRequestDomain)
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
          this.postRepository
            .createReportedPost(createReportedPostRequestDomain)
            .then((reportedPostResponseDomain: PostTypes.ReportedPostResponseDomain) => {
              resolve(reportedPostResponseDomain);
            });
        })
        .catch((err: MongooseError) => {
          reject(err);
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
        this.postRepository.deletePostById(postId),
        this.postRepository.deleteAllLikedByPostId(postId),
        this.postRepository.deleteAllSavedByPostId(postId),
        this.postRepository.deleteAllReportedByPostId(postId),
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
