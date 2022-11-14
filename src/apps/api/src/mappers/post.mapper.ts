import { IPost } from '../models/post.model';

export class PostMapper {
  /**
   * Private helper method to delete null or undefined values in an object
   * @param {object} obj - the object to delete null or undefined values from
   * @returns {object} - the object with null or undefined values deleted
   */
  private deleteNullUndefinedValues(obj: object): object {
    Object.keys(obj).forEach((key: string) => {
      obj[key as keyof typeof obj] ? {} : delete obj[key as keyof typeof obj];
    });
    return obj;
  }

  /**
   * Map from PostRequestDto to PostRequestDomain
   */
  public postRequestDtoToDomain(postDto: PostTypes.PostRequestDto): PostTypes.PostRequestDomain {
    return this.deleteNullUndefinedValues(postDto);
  }

  /**
   * Map from CreatePostRequestDto to CreatePostRequestDomain
   */
  public createPostRequestDtoToDomain(
    createPostRequestDto: PostTypes.CreatePostRequestDto,
  ): PostTypes.CreatePostRequestDomain {
    return createPostRequestDto;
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
      tags: postDocument.tags,
      taggedUsers: postDocument.taggedUsers as unknown as string[],
    };
  }

  /**
   * Map from PostResponseDomain to PostResponseDto
   */
  public postResponseDomainToDto(postResponseDomain: PostTypes.PostResponseDomain): PostTypes.PostResponseDto {
    return {
      _id: postResponseDomain._id,
      mediaKey: postResponseDomain.mediaKey,
      owner: postResponseDomain.owner,
      caption: postResponseDomain.caption,
      location: postResponseDomain.location,
      tags: postResponseDomain.tags,
      taggedUsers: postResponseDomain.taggedUsers,
    };
  }
}
