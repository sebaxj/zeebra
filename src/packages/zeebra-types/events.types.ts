import { Schema } from 'mongoose';
import { Optional } from './annotations';
import type { GeoJSONPoint, RestrictedUserResponseDto } from './index';

/**
 * Event entity object from Mongoose driver.
 */
export class EventEntity {
  public id: Schema.Types.ObjectId;
  public hostId: Schema.Types.ObjectId;
  public inviteUsers: Schema.Types.ObjectId[];
  public location: GeoJSONPoint;
  public time: Date;
  public name: string;
  public address: string;
  public description: string;
  public public: boolean;
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * Event Response entity object from Mongoose driver.
 */
export class EventResponseEntity {
  public _id: Schema.Types.ObjectId;
  public eventId: Schema.Types.ObjectId;
  public userId: Schema.Types.ObjectId;
  public response: 'yes' | 'no' | 'undecided';
  public createdAt: Date;
  public updatedAt: Date;
  public __v: number;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     CreateEventDto:
 *       type: object
 *       required:
 *         - inviteUsers
 *         - location
 *         - name
 *         - address
 *         - description
 *       properties:
 *         inviteUsers:
 *           type: string[]
 *           description: Array of user ids to invite to the event
 *         location:
 *           type: GeoJSONPoint
 *           description: Location of the event
 *         time:
 *           type: Date
 *           description: Date and time of the event
 *         name:
 *           type: string
 *           description: Name of the event
 *         address:
 *           type: string
 *           description: Address of the event
 *         description:
 *           type: string
 *           description: Description of the event
 *       example:
 *         location: {
 *           type: 'Point'
 *           coordinates: [0, 0]
 *         }
 *         inviteUsers: ['63e053919952420d0bfb7571']
 *         time: '2021-01-01T00:00:00.000Z'
 *         name: 'My Event'
 *         address: false
 *         description: 'This is my event'
 */
export class CreateEventRequestDto {
  public inviteUsers: string[] = [];
  public location: GeoJSONPoint = {
    type: 'Point',
    coordinates: [0, 0],
  };

  @Optional()
  public time?: Date = undefined;

  public name: string = '';
  public address: string = '';
  public description: string = '';
}

export class EventUserResponseDomain
  implements
    Omit<EventResponseEntity, '_id' | 'createdAt' | 'updatedAt' | '__v' | 'eventId' | 'userId'>
{
  public _id: string;
  public eventId: string;
  public userId: string;
  public response: 'yes' | 'no' | 'undecided';
}

/**
 * @swagger
 * components:
 *   schemas:
 *     EventResponseDto:
 *       type: object
 *       required:
 *         - _id
 *         - hostId
 *         - inviteUsers
 *         - location
 *         - time
 *         - name
 *         - address
 *         - description
 *         - createdAt
 *       properties:
 *         _id:
 *           type: string
 *           description: Event Response MongoDB ID
 *         hostId:
 *           type: UserTypes.UserRestrictedResponseDto
 *           description: Populated host user object
 *         inviteUsers:
 *           type: string[]
 *           description: Array of user ids to invite to the event
 *         location:
 *           type: GeoJSONPoint
 *           description: Location of the event
 *         time:
 *           type: Date
 *           description: Date of the event
 *         name:
 *           type: string
 *           description: Name of the event
 *         address:
 *           type: string
 *           description: Address of the event
 *         description:
 *           type: string
 *           description: Description of the event
 *         createdAt:
 *           type: Date
 *           description: Date the event was created
 *       example:
 *         _id: '63e053919952420d0bfb7571'
 *         hostId: {
 *           _id: 63e053919952420d0bfb7571
 *           username: johndoe
 *           firstName: John
 *           lastName: Doe
 *           profilePicture: default
 *           private: false
 *           verified: false
 *         }
 *         inviteUsers: ['63e053919952420d0bfb7571']
 *         location: {
 *           type: 'Point'
 *           coordinates: [0, 0]
 *         }
 *         time: '2021-01-01T00:00:00.000Z'
 *         name: 'My Event'
 *         address: false
 *         description: 'This is my event'
 *         createdAt: '2021-01-01T00:00:00.000Z'
 */
export class EventResponseDto implements Omit<CreateEventDto, 'hostId' | 'time'> {
  public hostId: RestrictedUserResponseDto;
  public inviteUsers: string[];
  public location: GeoJSONPoint;
  public time: Date;
  public name: string;
  public address: string;
  public description: string;
  public cratedAt: Date;
}
