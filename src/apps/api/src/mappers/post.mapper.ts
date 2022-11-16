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
   * Map populated IPost to PopulatedPostResponseDomain
   */
  public IPostToPopulatedPostResponseDomain(postDocument: IPost): PostTypes.PopulatedPostResponseDomain {
    return {
      _id: (postDocument._id as any).toString(),
      mediaKey: postDocument.mediaKey as string,
      owner: {
        _id: (postDocument.owner as any)._id.toString(),
        private: (postDocument.owner as any).private,
      },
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

  /**
   * Map from PopulatedPostResponseDomain to PostResponseDto
   */
  public populatedPostResponseDomainToDto(
    populatedPostResponseDomain: PostTypes.PopulatedPostResponseDomain,
  ): PostTypes.PostResponseDto {
    return {
      _id: populatedPostResponseDomain._id,
      mediaKey: populatedPostResponseDomain.mediaKey,
      owner: populatedPostResponseDomain.owner._id,
      caption: populatedPostResponseDomain.caption,
      location: populatedPostResponseDomain.location,
      tags: populatedPostResponseDomain.tags,
      taggedUsers: populatedPostResponseDomain.taggedUsers,
    };
  }
}
