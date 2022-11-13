import { IPost } from '../models/post.model';

export class PostMapper {
  /**
   * Map from PostRequestDto to PostRequestDomain
   */
  public postRequestDtoToDomain(postDto: PostTypes.PostRequestDto): PostTypes.PostRequestDomain {
    return postDto;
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
