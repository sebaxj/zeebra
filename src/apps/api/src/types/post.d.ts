/**
 * Global types and interfaces for Posts
 */
declare namespace PostTypes {
  /**
   * Post Request DTO interface
   */
  interface PostRequestDto {
    owner?: string;
    location?: string;
    tags?: string[];
    taggedUsers?: string[];
  }

  /**
   * Post Request Domain interface
   */
  interface PostRequestDomain extends PostRequestDto {}

  /**
   * CreatePostRequestDto interface
   */
  interface CreatePostRequestDto {
    mediaKey: string;
    owner: string;
    location: string;
    tags: string[];
    taggedUsers: string[];
  }

  /**
   * CreatePostRequestDomain interface
   */
  interface CreatePostRequestDomain extends CreatePostRequestDto {}

  /**
   * UpdatePostRequestDto interface
   */
  interface UpdatePostRequestDto {
    location?: string;
    caption?: string;
    tags?: string[];
    taggedUsers?: string[];
  }

  /**
   * UpdatePostRequestDomain interface
   */
  interface UpdatePostRequestDomain extends UpdatePostRequestDto {}

  /**
   * Post Response DTO interface
   */
  interface PostResponseDto {
    _id: string;
    mediaKey: string;
    owner: string;
    caption: string;
    location: string;
    tags: string[];
    taggedUsers: string[];
  }

  /**
   * Post Response Domain interface
   */
  interface PostResponseDomain extends PostResponseDto {}
}
