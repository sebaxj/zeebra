import * as OneSignal from '@onesignal/node-onesignal';
import { Service } from 'typedi';
import { EventEntity } from '../models/event.model';
import { MongooseError, Types } from 'mongoose';
import EventRepository from '../repository/event.repository';
import UserRepository from '../repository/user.repository';
import { CreateEventDto, EventDto, EventRSVPDto, IEvent, IEventRSVP } from '../types/event.types';
import Jwt from '../types/jwt.types';
import { UserEntity } from '../models/user.model';
import { createLog, Logger } from '../utils/logger';
import EventMapper from '../mappers/event.mapper';

@Service()
export default class EventService {
  private readonly onesignalClient: OneSignal.DefaultApi;

  constructor(
    private readonly userRepository: UserRepository,
    private readonly eventRepository: EventRepository,
  ) {
    this.onesignalClient = new OneSignal.DefaultApi(
      OneSignal.createConfiguration({
        authMethods: {
          app_key: {
            tokenProvider: { getToken: () => process.env.ONESIGNAL_API_KEY! },
          },
        },
      }),
    );
  }

  public async createEvent(createEventDto: CreateEventDto, jwt: Jwt): Promise<EventDto> {
    return new Promise((resolve, reject) => {
      // get all non-blocked users and followed users from invite list
      this.userRepository
        .getUserAggregation([
          {
            $match: {
              _id: {
                $in: createEventDto.inviteUsers
                  ? createEventDto.inviteUsers.map((inviteUser) => new Types.ObjectId(inviteUser))
                  : [],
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
          // extract OneSignal IDs
          const oneSignalUserIds: string[] = [];
          invitedUsers.forEach((user: UserEntity) => {
            if (user.onesignalId) oneSignalUserIds.push(user.onesignalId);
          });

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
            return resolve(EventMapper.eventEntityToDto(eventEntity as IEvent));
          }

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

  public async getEvent(
    eventId: string,
    populateFields: string[],
    requestingUserId?: string,
  ): Promise<EventDto> {
    return new Promise((resolve, reject) => {
      if (!requestingUserId) {
        this.eventRepository
          .getEventUnauthenticated(eventId, populateFields)
          .then((event: IEvent) => {
            return resolve(EventMapper.eventEntityToDto(event));
          })
          .catch((err: MongooseError) => {
            Logger.error(
              createLog('EventService.getEvent: Error getting event', `Event ID: ${eventId}`, err),
            );
            return reject(err);
          });
      } else {
        this.eventRepository
          .getEventAuthenticated(eventId, requestingUserId, populateFields)
          .then((event: IEvent) => {
            return resolve(EventMapper.eventEntityToDto(event));
          })
          .catch((err: MongooseError) => {
            Logger.error(
              createLog('EventService.getEvent: Error getting event', `Event ID: ${eventId}`, err),
            );
            return reject(err);
          });
      }
    });
  }

  public async getEventRSVPs(eventId: string, populateFields: string[]): Promise<EventRSVPDto[]> {
    return new Promise((resolve, reject) => {
      this.eventRepository
        .getEventRSVPs(eventId, populateFields)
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
    populateFields: string[] = [],
  ): Promise<EventDto> {
    return new Promise((resolve, reject) => {
      // update event response
      this.eventRepository
        .updateEventResponse(eventId, response, userId)
        .then(() => {
          if (response === 'yes') {
            this.eventRepository
              .updateEvent(eventId, { $addToSet: { inviteUsers: userId } }, populateFields)
              .then((event: IEvent) => {
                return resolve(EventMapper.eventEntityToDto(event));
              })
              .catch((err: Error) => {
                Logger.error(
                  createLog(
                    'EventService.updateEventRSVP: Error updating event',
                    `Event ID: ${eventId}`,
                    err,
                  ),
                );
                return reject(err);
              });
          } else {
            this.getEvent(eventId, populateFields, userId)
              .then((event: EventDto) => {
                return resolve(event);
              })
              .catch((err: Error) => {
                return reject(err);
              });
          }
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
