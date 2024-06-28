import { Service } from 'typedi';
import { FilterQuery, MongooseError, PipelineStage, Types } from 'mongoose';
import { EventEntity } from '../models/event.model.js';
import EventRepository from '../repository/event.repository.js';
import UserRepository from '../repository/user.repository.js';
import {
  CreateEventDto,
  EventDto,
  EventRSVPDto,
  IEvent,
  IEventRSVP,
} from '../types/event.types.js';
import Jwt from '../types/jwt.types.js';
import { UserEntity } from '../models/user.model.js';
import { createLog, Logger } from '../utils/logger.js';
import EventMapper from '../mappers/event.mapper.js';

@Service()
export default class EventService {
  // private readonly onesignalClient: OneSignal.DefaultApi;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly eventRepository: EventRepository,
  ) {
    /* this.onesignalClient = new OneSignal.DefaultApi(
      OneSignal.createConfiguration({
        authMethods: {
          app_key: {
            tokenProvider: { getToken: () => process.env.ONESIGNAL_API_KEY! },
          },
        },
      }),
    ); */
  }

  public async createEvent(createEventDto: CreateEventDto, jwt: Jwt): Promise<EventDto> {
    return new Promise((resolve, reject) => {
      // get all non-blocked users and followed users from invite list
      this.userRepository
        .getUserAggregation([
          {
            $match: {
              _id: {
                $in: [],
              },
            },
          },
          {
            $lookup: {
              from: 'user-relationships',
              let: {
                id: '$_id',
              },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        {
                          $or: [
                            {
                              $eq: ['$$id', '$primaryUserId'],
                            },
                            {
                              $eq: ['$$id', '$secondaryUserId'],
                            },
                          ],
                        },
                        {
                          $eq: ['$blocked', true],
                        },
                        {
                          $ne: ['$$id', new Types.ObjectId(jwt.id)],
                        },
                      ],
                    },
                  },
                },
              ],
              as: 'blocked_user',
            },
          },
          {
            $match: {
              blocked_user: {
                $eq: [],
              },
            },
          },
        ])
        .then(async (invitedUsers: UserEntity[]) => {
          /*
          // extract OneSignal IDs
          const oneSignalUserIds: string[] = [];
          if (oneSignalUserIds.length !== 0) {
            // build notification
            const notification = new OneSignal.Notification();
            notification.app_id = process.env.ONESIGNAL_APP_ID!;
            notification.contents = {
              en: `${
                createEventDto.public ? jwt.firstName : 'Someone'
              } invited you to ${`${createEventDto.description} at ${createEventDto.address}`}${
                createEventDto.public ? '!' : ' \uD83D\uDC40'
              }`,
            };
            notification.headings = {
              en: 'Zeebra',
            };
            notification.buttons = [
              {
                id: 'accept',
                text: `Tell ${createEventDto.public ? jwt.firstName : 'them'} yes`,
                icon: 'hand.thumbsup',
              },
              {
                id: 'decline',
                text: `Tell ${createEventDto.public ? jwt.firstName : 'them'} you can't make it`,
                icon: 'hand.thumbdown',
              },
            ];

            // create event domain in the database
            const eventEntity: EventEntity = await this.eventRepository.createEvent({
              ...createEventDto,
              hostId: jwt.id,
            });

            notification.data = {
              event: {
                eventId: eventEntity._id,
              },
            };

            // send to OneSignal User Ids
            notification.include_player_ids = oneSignalUserIds;
            const response: OneSignal.CreateNotificationSuccessResponse =
              await this.onesignalClient.createNotification(notification);
            if (response.errors)
              Logger.error(
                createLog(
                  'EventService.createEvent: Error sneding notification',
                  `Host User ID: ${jwt.id}`,
                  response.errors,
                ),
              );

            return resolve(EventMapper.eventEntityToDto(eventEntity));
          }
          */

          // create event domain in the database
          const eventEntity: EventEntity = await this.eventRepository.createEvent({
            ...createEventDto,
            hostId: jwt.id,
          });
          return resolve(EventMapper.eventEntityToDto(eventEntity as IEvent));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              'EventService.createEvent: Error creating event',
              `Host User ID: ${jwt.id}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public async getEvent(eventId: string, requestingUserId?: string): Promise<EventDto> {
    return new Promise((resolve, reject) => {
      const matchOrPipeline: FilterQuery<EventEntity>[] = [];
      if (requestingUserId) {
        matchOrPipeline.push(
          {
            'hostId._id': new Types.ObjectId(requestingUserId),
          },
          {
            'responses.userId': new Types.ObjectId(requestingUserId),
          },
        );
      } else {
        matchOrPipeline.push({});
      }

      this.eventRepository
        .getEventAggregation([
          {
            $match: {
              _id: new Types.ObjectId(eventId),
            },
          },
          {
            $lookup: {
              from: 'users',
              localField: 'hostId',
              foreignField: '_id',
              as: 'hostId',
            },
          },
          {
            $unwind: '$hostId',
          },
          {
            $lookup: {
              from: 'event-rsvps',
              localField: '_id',
              foreignField: 'eventId',
              as: 'responses',
            },
          },
          {
            $match: {
              $or: matchOrPipeline,
            },
          },
          { $limit: 1 },
        ])
        .then((event: IEvent[]) => {
          if (event.length === 1 && event[0]) {
            return resolve(EventMapper.eventEntityToDto(event[0]));
          }

          Logger.error(
            createLog('EventService.getEvent: Event not found', `Event ID: ${eventId}`, null),
          );
          return reject(new Error('Event not found'));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog('EventService.getEvent: Error getting event', `Event ID: ${eventId}`, err),
          );
          return reject(err);
        });
    });
  }

  public async searchEvents(query?: string, requestingUserId?: string): Promise<EventDto[]> {
    return new Promise((resolve, reject) => {
      // create an event aggergation pipeline where if a reequestingUserId is provided, the pipeline will search for
      // events that the user is invited to and events that the user is hosting.
      const lookupPipeline: PipelineStage.Match[] = [];
      const matchOrPipeline: FilterQuery<EventEntity>[] = [];
      if (requestingUserId) {
        lookupPipeline.push({
          $match: {
            userId: new Types.ObjectId(requestingUserId),
          },
        });
        matchOrPipeline.push(
          {
            hostId: new Types.ObjectId(requestingUserId),
          },
          {
            'rsvps.userId': new Types.ObjectId(requestingUserId),
          },
        );
      } else {
        matchOrPipeline.push({});
      }

      this.eventRepository
        .getEventAggregation([
          {
            $lookup: {
              from: 'event-rsvps',
              localField: '_id',
              foreignField: 'eventId',
              pipeline: lookupPipeline,
              as: 'rsvps',
            },
          },
          {
            $match: {
              $or: matchOrPipeline,
            },
          },
          {
            $lookup: {
              from: 'users',
              localField: 'hostId',
              foreignField: '_id',
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    firstName: 1,
                    lastName: 1,
                    profilePicture: 1,
                  },
                },
              ],
              as: 'hostId',
            },
          },
          {
            $unwind: '$hostId',
          },
          {
            $limit: 20,
          },
        ])
        .then((events: IEvent[]) => {
          return resolve(events.map((e: IEvent) => EventMapper.eventEntityToDto(e)));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog('EventService.searchEvents: Error searching events', `Query: ${query}`, err),
          );
          return reject(err);
        });
    });
  }

  public async getEventRSVPs(eventId: string): Promise<EventRSVPDto[]> {
    return new Promise((resolve, reject) => {
      this.eventRepository
        .getEventRSVPs(eventId)
        .then((eventRsvps: IEventRSVP[]) => {
          return resolve(eventRsvps.map((e: IEventRSVP) => EventMapper.eventRSVPEntityToDto(e)));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              'EventService.getEventRSVPs: Error getting event responses',
              `Event ID: ${eventId}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public async updateEventRSVP(
    eventId: string,
    response: string,
    userId: string,
  ): Promise<EventDto> {
    return new Promise((resolve, reject) => {
      // update event response
      this.eventRepository
        .updateEventResponse(eventId, response, userId)
        .then(() => {
          this.getEvent(eventId, userId)
            .then((event: EventDto) => {
              return resolve(event);
            })
            .catch((err: Error) => {
              return reject(err);
            });
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              'EventService.updateEventRSVP: Error updating event RSVP',
              `Event ID: ${eventId}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }
}
