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
