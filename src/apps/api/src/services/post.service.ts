import { MongooseError } from 'mongoose';
import { PostMapper } from '../mappers/post.mapper';
import { LikedPost } from '../models/likedPost.model';
import { IPost, Post } from '../models/post.model';
import { SavedPost } from '../models/savedPost.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export class PostService {
  postMapper: PostMapper;

  constructor(postMapper: PostMapper) {
    this.postMapper = postMapper;
  }

  /**
   * Private method to get all posts by filters, sorted by descending createdAt date
   * @param {PostRequestDomain} postRequestDomain - the post request domain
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
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllLikedPostsByOwnerFromDatabase(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      LikedPost.deleteMany({ owner: owner })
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
   * Private method to delete all saved posts
   * @param {string} owner - the owner Id
   * @returns {Promise<object>} - DeleteResult
   */
  private deleteAllSavedPostsByOwnerFromDatabase(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      SavedPost.deleteMany({ owner: owner })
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
   * Function to asynchronously delete all posts, liked post documents, and saved post documents by owner
   * @param {string} owner - the owner of the posts
   * @returns {Promise<object>} - DeleteResult
   */
  public deleteAllPostsByOwner(owner: string): Promise<object> {
    return new Promise((resolve, reject) => {
      const deletedPostDocumentsResponse = this.deleteAllPostsByOwnerFromDatabase(owner);
      const deletedLikedPostDocumentsResponse = this.deleteAllLikedPostsByOwnerFromDatabase(owner);
      const deletedSavedPostDocumentsResponse = this.deleteAllSavedPostsByOwnerFromDatabase(owner);
      Promise.all([deletedPostDocumentsResponse, deletedLikedPostDocumentsResponse, deletedSavedPostDocumentsResponse])
        .then((responses) => {
          resolve(responses);
        })
        .catch((err: MongooseError) => {
          // error deleting the posts
          reject(err);
        });
    });
  }
}
