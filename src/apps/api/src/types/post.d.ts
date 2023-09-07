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
   * @swagger
   * components:
   *   schemas:
   *     CreatePostRequestDto:
   *       type: object
   *       required:
   *         - owner
   *         - location
   *         - properties
   *       properties:
   *         mediaKey:
   *           type: string
   *           description: S3 key for the media. Provided by middleware.
   *         owner:
   *           type: string
   *           description: Owner MongoDB ID
   *         location:
   *           type: object
   *           description: GeoJSON Point
   *         properties:
   *           type: object
   *           description: Post location metadata
   *         caption:
   *           type: string
   *           description: Post caption
   *         tags:
   *           type: string[]
   *           description: Post tags
   *         taggedUsers:
   *           type: string[]
   *           description: Tagged user MongoDB IDs
   *       example:
   *         owner: 63e053919952420d0bfb7571
   *         location: {
   *             type: 'Point',
   *             coordinates: [0, 0]
   *         }
   *         properties: {
   *             name: 'Alpine Inn'
   *         }
   *         caption: 'This is a test post.'
   *         tags: ['cafe', 'music']
   *         taggedUsers: ['63e053919952420d0bfb7572']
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
   * @swagger
   * components:
   *   schemas:
   *     PostResponseDto:
   *       type: object
   *       required:
   *         - _id
   *         - mediaKey
   *         - owner
   *         - caption
   *         - location
   *         - properties
   *         - tags
   *         - taggedUsers
   *       properties:
   *         _id:
   *           type: string
   *           description: MongoDB document id
   *         mediaKey:
   *           type: string
   *           description: S3 key for the media
   *         owner:
   *           type: string
   *           description: Owner MongoDB ID
   *         location:
   *           type: object
   *           description: GeoJSON Point
   *         properties:
   *           type: object
   *           description: Post location metadata
   *         caption:
   *           type: string
   *           description: Post caption
   *         tags:
   *           type: string[]
   *           description: Post tags
   *         taggedUsers:
   *           type: string[]
   *           description: Tagged user MongoDB IDs
   *       example:
   *         _id: 63e053919952420d0bfb7572
   *         mediaKey: 123456-1234-1234-1234-12345
   *         owner: 63e053919952420d0bfb7571
   *         location: {
   *             type: 'Point',
   *             coordinates: [0, 0]
   *         }
   *         properties: {
   *             name: 'Alpine Inn'
   *         }
   *         caption: 'This is a test post.'
   *         tags: ['cafe', 'music']
   *         taggedUsers: ['63e053919952420d0bfb7573']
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
