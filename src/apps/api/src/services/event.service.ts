import { ObjectId } from 'mongodb';
import * as OneSignal from '@onesignal/node-onesignal';
import EventRepository from '../repository/event.repository';
import UserRepository from '../repository/user.repository';

export default class EventService {
  userRepository: UserRepository;

  eventRepository: EventRepository;

  onesignalClient: OneSignal.DefaultApi;

  constructor() {
    this.userRepository = new UserRepository();
    this.eventRepository = new EventRepository();
    this.onesignalClient = new OneSignal.DefaultApi(
      OneSignal.createConfiguration({
        authMethods: {
          app_key: {
            tokenProvider: { getToken: () => process.env.ONESIGNAL_API_KEY as string },
          },
        },
      }),
    );
  }

  /**
   * Function to invite users to a location
   * @param {InviteUsersRequestDomain} inviteUsersRequestDomain
   * @param {string} hostName
   * @returns {Promise<EventTypes.EventDomain>} promise which resolves to event domain object
   */
  public inviteUsers(
    inviteUsersRequestDomain: EventTypes.CreateEventDomain,
    hostName: string,
  ): Promise<EventTypes.EventDomain> {
    return new Promise((resolve, reject) => {
      // TODO: convert user lookup and follower relationship lookup into agggregation pipieline
      // translate requested usernames into user IDs
      this.userRepository
        .getManyUsers([
          [
            {
              $match: {
                _id: {
                  $in: inviteUsersRequestDomain.inviteUsers.map((id: string) => new ObjectId(id)),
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
                            $ne: ['$$id', new ObjectId(inviteUsersRequestDomain.hostId)],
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
          ],
        ])
        .then(async (userDomains: UserTypes.UserResponseDomain[]) => {
          // extract OneSignal IDs
          const oneSignalUserIds: string[] = [];
          userDomains.forEach((user: UserTypes.UserResponseDomain) => {
            if (user.onesignalId) oneSignalUserIds.push(user.onesignalId);
          });

          // FIX: if (oneSignalUserIds.length === 0) return resolve(true);
          oneSignalUserIds.push('f8175ca0-1f91-4277-b3aa-e7c12267ff9f');

          // build notification
          const notification = new OneSignal.Notification();
          notification.app_id = process.env.ONESIGNAL_APP_ID as string;
          notification.contents = {
            en: `${inviteUsersRequestDomain.public ? hostName : 'Someone'} invited you to ${
              inviteUsersRequestDomain.name === inviteUsersRequestDomain.description
                ? inviteUsersRequestDomain.name
                : `${inviteUsersRequestDomain.description} at ${inviteUsersRequestDomain.name}`
            }${inviteUsersRequestDomain.public ? '!' : ' \uD83D\uDC40'}`,
          };
          notification.headings = {
            en: 'Zeebra',
          };
          notification.buttons = [
            {
              id: 'accept',
              text: `Tell ${inviteUsersRequestDomain.public ? hostName : 'them'} yes`,
              icon: 'hand.thumbsup',
            },
            {
              id: 'decline',
              text: `Tell ${inviteUsersRequestDomain.public ? hostName : 'them'} you can't make it`,
              icon: 'hand.thumbdown',
            },
          ];

          const eventDomain: EventTypes.EventDomain = await this.eventRepository.createEvent(
            inviteUsersRequestDomain,
          );

          notification.data = {
            event: {
              type: 'invite',
              eventId: eventDomain._id,
            },
          };

          // send to OneSignal User Ids
          notification.include_player_ids = oneSignalUserIds;
          const response: OneSignal.CreateNotificationSuccessResponse =
            await this.onesignalClient.createNotification(notification);
          if (response.errors) return reject(JSON.stringify(response.errors));
          return resolve(eventDomain);
        })
        .catch((err: Error) => {
          return reject(err.message);
        });
    });
  }

  /**
   * Function to get an event by ID
   * @param {string} eventId
   * @param {string} userId
   * @returns {Promise<[EventTypes.EventDomain, EventTypes.EventResponseDomain[]]>} promise which resolves to event domain object
   */
  public getEvent(
    eventId: string,
    userId: string,
  ): Promise<[EventTypes.EventDomain, EventTypes.EventResponseDomain[]]> {
    return new Promise((resolve, reject) => {
      // get event and event repsonses asynchonously
      Promise.allSettled([
        // get event
        this.eventRepository.getEvent(eventId, userId),
        // get event responses
        this.eventRepository.getEventResponses(eventId),
      ]).then(
        (
          it: [
            PromiseSettledResult<EventTypes.EventDomain>,
            PromiseSettledResult<EventTypes.EventResponseDomain[]>,
          ],
        ) => {
          if (it[0].status === 'rejected')
            return reject(new Error(`Could not get event ${eventId}`));
          if (it[1].status === 'rejected')
            return reject(new Error(`Could not get event responses for event ${eventId}`));

          // both promises resolved successfully
          return resolve([it[0].value, it[1].value]);
        },
      );
    });
  }

  /**
   * Function to update an event response
   * @param {string} eventId
   * @param {string} userId
   * @param {string} response
   * @returns {Promise<[EventTypes.EventDomain, EventTypes.EventResponseDomain[]]>} promise which resolves to event domain object
   */
  public updateEventResponse(
    eventId: string,
    userId: string,
    response: string,
  ): Promise<[EventTypes.EventDomain, EventTypes.EventResponseDomain[]]> {
    return new Promise((resolve, reject) => {
      // update event response
      this.eventRepository
        .updateEventResponse(eventId, userId, response)
        .then(() => {
          this.getEvent(eventId, userId)
            .then(
              ([eventDomain, eventResponsesDomain]: [
                EventTypes.EventDomain,
                EventTypes.EventResponseDomain[],
              ]) => {
                return resolve([eventDomain, eventResponsesDomain]);
              },
            )
            .catch((err: string) => {
              return reject(err);
            });
        })
        .catch((err: string) => {
          return reject(err);
        });
    });
  }
}
