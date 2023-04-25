/**
 * Global types and interfaces for Posts
 */
declare namespace PostTypes {
  /**
   * GeoJSON Point interface
   */
  interface GeoJSONPoint {
    type: 'Point';
    coordinates: [number, number];
    // properties?: {
    //   name?: string;
    // };
  }

  /**
   * Post Request DTO interface
   */
  interface PostRequestDto {
    owner?: string | undefined;
    location?: GeoJSONPoint | undefined;
    tags?: string[] | undefined;
    taggedUsers?: string[] | undefined;
    coordinates?: [number, number] | undefined;
    properties?:
      | {
          name: string;
        }
      | undefined;
  }

  /**
   * Post Request Domain interface
   */
  interface PostRequestDomain extends Omit<PostRequestDto, 'tags' & 'taggedUsers'> {
    tags?: { $in: string[] };
    taggedUsers?: { $in: string[] };
  }

  /**
   * CreatePostRequestDto interface
   */
  interface CreatePostRequestDto {
    mediaKey: string;
    owner: string;
    location: GeoJSONPoint;
    properties: {
      name: string;
    };
    caption?: string;
    tags?: string[];
    taggedUsers?: string[];
  }

  /**
   * CreatePostRequestDomain interface
   */
  interface CreatePostRequestDomain extends CreatePostRequestDto {}

  /**
   * CreateLikedPostRequestDto interface
   */
  interface CreateLikedPostRequestDto {
    postId: string;
    likedById: string;
  }

  /**
   * CreateLikedPostRequestDomain interface
   */
  interface CreateLikedPostRequestDomain extends CreateLikedPostRequestDto {}

  /**
   * LikedPostResponseDto interface
   */
  interface LikedPostResponseDto extends CreateLikedPostRequestDto {
    _id: string;
  }

  /**
   * LikedPostResponseDomain interface
   */
  interface LikedPostResponseDomain extends LikedPostResponseDto {}

  /**
   * UnlikedPostRequestDto interface
   */
  interface UnlikePostRequestDto extends CreateLikedPostRequestDto {}

  /**
   * UnlikePostRequestDomain interface
   */
  interface UnlikePostRequestDomain extends UnlikePostRequestDto {}

  /**
   * CreateSavedPostRequestDto interface
   */
  interface CreateSavedPostRequestDto {
    postId: string;
    savedById: string;
  }

  /**
   * CreateSavedPostRequestDomain interface
   */
  interface CreateSavedPostRequestDomain extends CreateSavedPostRequestDto {}

  /**
   * SavedPostResponseDto interface
   */
  interface SavedPostResponseDto extends CreateSavedPostRequestDto {
    _id: string;
  }

  /**
   * SavedPostResponseDomain interface
   */
  interface SavedPostResponseDomain extends SavedPostResponseDto {}

  /**
   * UnsavePostRequestDto interface
   */
  interface UnsavePostRequestDto extends CreateSavedPostRequestDto {}

  /**
   * UnsavePostRequestDomain interface
   */
  interface UnsavePostRequestDomain extends UnsavePostRequestDto {}

  /**
   * CreateReportedPostRequestDto interface
   */
  interface CreateReportedPostRequestDto {
    postId: string;
    reportedById: string;
  }

  /**
   * CreateReportedPostRequestDomain interface
   */
  interface CreateReportedPostRequestDomain extends CreateReportedPostRequestDto {}

  /**
   * ReportedPostResponseDto interface
   */
  interface ReportedPostResponseDto extends CreateReportedPostRequestDto {
    _id: string;
  }

  /**
   * ReportedPostResponseDomain interface
   */
  interface ReportedPostResponseDomain extends ReportedPostResponseDto {}

  /**
   * UpdatePostRequestDto interface
   */
  interface UpdatePostRequestDto {
    properties?: {
      name: string;
    };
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
    location: GeoJSONPoint;
    properties: {
      name: string;
    };
    tags: string[];
    taggedUsers: string[];
  }

  /**
   * Post Response Domain interface
   */
  interface PostResponseDomain extends PostResponseDto {}

  /**
   * Post Response Domain interface with a populated owner field with _id and private
   */
  interface PopulatedPostResponseDomain extends Omit<PostResponseDomain, 'owner'> {
    owner: UserTypes.UserResponseRestrictedDto;
    numberOfLikes: number;
  }

  /**
   * DeletedPostResponseDomain interface
   */
  interface DeletedPostResponseDomain {
    deletedPost: PostResponseDomain;
    deletedAllLiked: boolean;
    deletedAllSaved: boolean;
    deletedAllReported: boolean;
  }
}
