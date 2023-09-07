import { ILikedPost } from '../models/likedPost.model';
import { IPost } from '../models/post.model';
import { IReportedPost } from '../models/reportedPost.model';
import { ISavedPost } from '../models/savedPost.model';
import { IUser } from '../models/user.model';

export default class PostMapper {
  /**
   * Private helper method to delete null or undefined values in an object
   * @param {object} obj - the object to delete null or undefined values from
   * @returns {object} - the object with null or undefined values deleted
   */
  private deleteNullUndefinedValues(obj: object): object {
    Object.keys(obj).forEach((key: string) => {
      obj[key as keyof typeof obj] != null ? {} : delete obj[key as keyof typeof obj];
    });
    return obj;
  }

  /**
   * Map from PostRequestDto to PostRequestDomain
   */
  public postRequestDtoToDomain(postDto: PostTypes.PostRequestDto): PostTypes.PostRequestDomain {
    const postDomain: PostTypes.PostRequestDomain = this.deleteNullUndefinedValues(postDto);
    if (postDomain.tags) {
      postDomain.tags = { $in: postDto.tags as string[] };
    }
    if (postDomain.taggedUsers) {
      postDomain.taggedUsers = { $in: postDto.taggedUsers as string[] };
    }
    return postDomain;
  }

  /**
   * Map from CreatePostRequestDto to CreatePostRequestDomain
   */
  public createPostRequestDtoToDomain(
    createPostRequestDto: PostTypes.CreatePostRequestDto,
  ): PostTypes.CreatePostRequestDomain {
    return this.deleteNullUndefinedValues(
      createPostRequestDto,
    ) as PostTypes.CreatePostRequestDomain;
  }

  /**
   * Map from CreateLikedPostRequestDto to CreateLikedPostRequestDomain
   */
  public createLikedPostRequestDtoToDomain(
    createLikedPostRequestDto: PostTypes.CreateLikedPostRequestDto,
  ): PostTypes.CreateLikedPostRequestDomain {
    return createLikedPostRequestDto;
  }

  /**
   * Map from ILikedPost to LikedPostResponseDomain
   */
  public ILikedPostToLikedPostResponseDomain(
    likedPostDocument: ILikedPost,
  ): PostTypes.LikedPostResponseDomain {
    return {
      _id: likedPostDocument._id.toString(),
      postId: likedPostDocument.postId.toString(),
      likedById: likedPostDocument.likedById.toString(),
    };
  }

  /**
   * Map from LikedPostResponseDomain to LikedPostResponseDto
   */
  public likedPostResponseDomainToDto(
    likedPostResponseDomain: PostTypes.LikedPostResponseDomain,
  ): PostTypes.LikedPostResponseDto {
    return likedPostResponseDomain;
  }

  /**
   * Map from UnlikePostRequestDto to UnlikePostRequestDomain
   */
  public unlikePostRequestDtoToDomain(
    unlikedPostRequestDto: PostTypes.UnlikePostRequestDto,
  ): PostTypes.UnlikePostRequestDomain {
    return unlikedPostRequestDto;
  }

  /**
   * Map from CreateSavedPostRequestDto to CreateSavedPostRequestDomain
   */
  public createSavedPostRequestDtoToDomain(
    createSavedPostRequestDto: PostTypes.CreateSavedPostRequestDto,
  ): PostTypes.CreateSavedPostRequestDomain {
    return createSavedPostRequestDto;
  }

  /**
   * Map from ISavedPost to SavedPostResponseDomain
   */
  public ISavedPostToSavedPostResponseDomain(
    savedPostDocument: ISavedPost,
  ): PostTypes.SavedPostResponseDomain {
    return {
      _id: savedPostDocument._id.toString(),
      postId: savedPostDocument.postId.toString(),
      savedById: savedPostDocument.savedById.toString(),
    };
  }

  /**
   * Map from SavedPostResponseDomain to SavedPostResponseDto
   */
  public savedPostResponseDomainToDto(
    savedPostResponseDomain: PostTypes.SavedPostResponseDomain,
  ): PostTypes.SavedPostResponseDto {
    return savedPostResponseDomain;
  }

  /**
   * Map from CreateReportedPostRequestDto to CreateReportedPostRequestDomain
   */
  public createReportedPostRequestDtoToDomain(
    createReportedPostRequestDto: PostTypes.CreateReportedPostRequestDto,
  ): PostTypes.CreateReportedPostRequestDomain {
    return createReportedPostRequestDto;
  }

  /**
   * Map from IReportedPost to ReportedPostResponseDomain
   */
  public IReportedPostToReportedPostResponseDomain(
    reportedPostDocument: IReportedPost,
  ): PostTypes.ReportedPostResponseDomain {
    return {
      _id: reportedPostDocument._id.toString(),
      postId: reportedPostDocument.postId.toString(),
      reportedById: reportedPostDocument.reportedById.toString(),
    };
  }

  /**
   * Map from ReportedPostResponseDomain to ReportedPostResponseDto
   */
  public reportedPostResponseDomainToDto(
    reportedPostResponseDomain: PostTypes.ReportedPostResponseDomain,
  ): PostTypes.ReportedPostResponseDto {
    return reportedPostResponseDomain;
  }

  /**
   * Map from UnsavePostRequestDto to UnsavePostRequestDomain
   */
  public unsavePostRequestDtoToDomain(
    unsavePostRequestDto: PostTypes.UnsavePostRequestDto,
  ): PostTypes.UnsavePostRequestDomain {
    return unsavePostRequestDto;
  }

  /**
   * Map from UpdatePostRequestDto to UpdatePostRequestDomain
   */
  public updatePostRequestDtoToDomain(
    updatePostRequestDto: PostTypes.UpdatePostRequestDto,
  ): PostTypes.UpdatePostRequestDomain {
    return this.deleteNullUndefinedValues(updatePostRequestDto);
  }

  /**
   * Map from IPost to PostResponseDomain
   */
  public IPostToPostResponseDomain(postDocument: IPost): PostTypes.PostResponseDomain {
    return {
      _id: (postDocument._id as any).toString(),
      mediaKey: postDocument.mediaKey as string,
      owner: postDocument.owner.toString(),
      caption: postDocument.caption as string,
      location: postDocument.location,
      properties: postDocument.properties,
      tags: postDocument.tags,
      taggedUsers: postDocument.taggedUsers as unknown as string[],
    };
  }

  /**
   * Map populated IPost to PopulatedPostResponseDomain
   */
  public IPostToPopulatedPostResponseDomain(
    postDocument: Omit<IPost, 'owner'> & { owner: IUser; numberOfLikes: number },
  ): PostTypes.PopulatedPostResponseDomain {
    return {
      _id: (postDocument._id as any).toString(),
      mediaKey: postDocument.mediaKey as string,
      owner: {
        _id: (postDocument.owner as IUser)._id.toString(),
        profilePicture: (postDocument.owner as IUser).profilePicture as string,
        username: (postDocument.owner as IUser).username as string,
        firstName: (postDocument.owner as IUser).firstName as string,
        lastName: (postDocument.owner as IUser).lastName as string,
        private: (postDocument.owner as IUser).private as boolean,
        verified: (postDocument.owner as IUser).verified as boolean,
        onesignalId: (postDocument.owner as IUser).onesignalId as string,
      },
      caption: postDocument.caption as string,
      location: postDocument.location,
      properties: postDocument.properties,
      tags: postDocument.tags,
      taggedUsers: postDocument.taggedUsers as unknown as string[],
      numberOfLikes: postDocument.numberOfLikes as number,
    };
  }

  /**
   * Map from PostResponseDomain to PostResponseDto
   */
  public postResponseDomainToDto(
    postResponseDomain: PostTypes.PostResponseDomain,
  ): PostTypes.PostResponseDto {
    return {
      _id: postResponseDomain._id,
      mediaKey: postResponseDomain.mediaKey,
      owner: postResponseDomain.owner,
      caption: postResponseDomain.caption,
      location: postResponseDomain.location,
      properties: postResponseDomain.properties,
      tags: postResponseDomain.tags,
      taggedUsers: postResponseDomain.taggedUsers,
    };
  }

  /**
   * Map from PopulatedPostResponseDomain to PopulatedPostResponseDto
   */
  public populatedPostResponseDomainToDto(
    populatedPostResponseDomain: PostTypes.PopulatedPostResponseDomain,
  ): Omit<PostTypes.PostResponseDto, 'owner'> & {
    owner: UserTypes.UserResponseRestrictedDto;
    numberOfLikes: number;
  } {
    return {
      _id: populatedPostResponseDomain._id,
      mediaKey: populatedPostResponseDomain.mediaKey,
      owner: populatedPostResponseDomain.owner,
      caption: populatedPostResponseDomain.caption,
      location: populatedPostResponseDomain.location,
      properties: populatedPostResponseDomain.properties,
      tags: populatedPostResponseDomain.tags,
      taggedUsers: populatedPostResponseDomain.taggedUsers,
      numberOfLikes: populatedPostResponseDomain.numberOfLikes,
    };
  }
}
