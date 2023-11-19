import { Schema } from 'mongoose';
import { Optional } from './annotations';
import type { GeoJSONPoint, RestrictedUserResponseDto } from './index';

/**
 * Post entity object from Mongoose driver.
 */
export class PostEntity {
  public id: Schema.Types.ObjectId;
  public mediaKey: string;
  public owner: Schema.Types.ObjectId;
  public caption: string;
  public location: GeoJSONPoint;
  public properties: {
    name: string;
  };
  public tags: string[];
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * Liked Post entity object from Mongoose driver.
 */
export class LikedPostEntity {
  public _id: Schema.Types.ObjectId;
  public postId: Schema.Types.ObjectId;
  public likedById: Schema.Types.ObjectId;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * Saved Post entity object from Mongoose driver.
 */
export class SavedPostEntity {
  public _id: Schema.Types.ObjectId;
  public postId: Schema.Types.ObjectId;
  public savedById: Schema.Types.ObjectId;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * Reported Post entity object from Mongoose driver.
 */
export class ReportedPostEntity {
  public _id: Schema.Types.ObjectId;
  public postId: Schema.Types.ObjectId;
  public reportedById: Schema.Types.ObjectId;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     PostsQueryDto:
 *       type: object
 *       properties:
 *         owner:
 *           type: string
 *           description: Powt owner MongoDB ID or username or first or last name
 *         location:
 *           type: GeoJSONPoint
 *           description: Post location
 *         tags:
 *           type: string[]
 *           description: Array of tags associated with the post
 *         properties:
 *           type: object
 *           description: Post location metadata
 *       example:
 *         owner: 63e053919952420d0bfb7571
 *         location: {
 *             type: 'Point',
 *             coordinates: [0, 0]
 *         }
 *         properties: {
 *             name: 'Alpine Inn'
 *         }
 *         tags: ['cafe', 'music']
 */
export class PostsQueryRequestDto {
  @Optional()
  public owner?: string = undefined;

  @Optional()
  public location?: GeoJSONPoint = undefined;

  @Optional()
  public tags?: string[] = undefined;

  @Optional()
  public properties?: {
    name: string;
  } = undefined;
}

export class PostsQueryRequestDomain implements Omit<PostsQueryRequestDto, 'tags'> {
  public owner?: string;
  public location?: GeoJSONPoint;
  public tags?: { $in: string[] };
  public properties?: {
    name: string;
  };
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
export class CreatePostRequestDto {
  public owner: string = '';
  public location: GeoJSONPoint = {
    type: 'Point',
    coordinates: [0, 0],
  };
  public properties: {
    name: string;
  } = {
    name: '',
  };

  @Optional()
  public caption?: string = undefined;

  @Optional()
  public tags?: string[] = undefined;
}

export class CreatePostRequestDomain extends CreatePostRequestDto {
  public mediaKey: string;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     UpdatePostRequestDto:
 *       type: object
 *       required:
 *       properties:
 *         properties:
 *           type: object
 *           description: Post location metadata
 *         location:
 *           type: object
 *           description: GeoJSON Point
 *         caption:
 *           type: string
 *           description: Post caption
 *         tags:
 *           type: string[]
 *           description: Post tags
 *       example:
 *         properties: {
 *             name: 'Alpine Inn'
 *         }
 *         location: {
 *             type: 'Point',
 *             coordinates: [0, 0]
 *         }
 *         caption: 'This is a test post.'
 *         tags: ['cafe', 'music']
 */
export class UpdatePostRequestDto {
  @Optional()
  public properties?: {
    name: string;
  } = undefined;

  @Optional()
  public location?: string = undefined;

  @Optional()
  public caption?: string = undefined;

  @Optional()
  public tags?: string[] = undefined;
}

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
 */
export class PostResponseDto
  implements NonNullable<Omit<PostEntity, 'id' | 'owner' | 'createdAt' | 'updatedAt' | '__v'>>
{
  public _id: string;
  public mediaKey: string;
  public owner: string;
  public caption: string;
  public location: GeoJSONPoint;
  public properties: {
    name: string;
  };
  public tags: string[];
}

/**
 * @swagger
 * components:
 *   schemas:
 *     PopulatedPostResponseDto:
 *       type: object
 *       required:
 *         - _id
 *         - mediaKey
 *         - owner
 *         - caption
 *         - location
 *         - properties
 *         - tags
 *       properties:
 *         _id:
 *           type: string
 *           description: MongoDB document id
 *         mediaKey:
 *           type: string
 *           description: S3 key for the media
 *         owner:
 *           type: UserTypes.RestrictedUserResponseDto
 *           description: User object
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
 *       example:
 *         _id: 63e053919952420d0bfb7572
 *         mediaKey: 123456-1234-1234-1234-12345
 *         owner: {
 *             id: '63e053919952420d0bfb7571',
 *             username: 'johndoe',
 *             firstName: 'John',
 *             lastName: 'Doe',
 *             profilePicture: 'default',
 *             private: false,
 *             verified: false,
 *         }
 *         location: {
 *             type: 'Point',
 *             coordinates: [0, 0]
 *         }
 *         properties: {
 *             name: 'Alpine Inn'
 *         }
 *         caption: 'This is a test post.'
 *         tags: ['cafe', 'music']
 */
export class PopulatedPostResponseDto implements Omit<PostResponseDto, 'owner'> {
  public _id: string;
  public mediaKey: string;
  public owner: RestrictedUserResponseDto;
  public caption: string;
  public location: GeoJSONPoint;
  public properties: {
    name: string;
  };
  public tags: string[];
  public numberOfLikes: number;
}
