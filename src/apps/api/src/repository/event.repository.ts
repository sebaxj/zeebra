import { HydratedDocument, Document, LeanDocument, MongooseError, Schema } from 'mongoose';
import EventMapper from '../mappers/event.mapper';
import { Event, IEvent } from '../models/event.model';
import { EventResponse, IEventResponse } from '../models/eventResponse.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export default class EventRepository {
  /**
   * Method to create a new event
   * @param {CreateEventDomain} createEventDomain - new event domain object
   * @returns {Promise<EventResponseDomain>} resolves to the created event domain object
   */
  public createEvent(
    createEventDomain: EventTypes.CreateEventDomain,
  ): Promise<EventTypes.EventDomain> {
    return new Promise((resolve, reject) => {
      const newEventDocument: HydratedDocument<IEvent> = new Event(createEventDomain);
      newEventDocument
        .save()
        .then(
          async (
            event: Document<unknown, any, IEvent> &
              Omit<
                IEvent &
                  Required<{
                    _id: Schema.Types.ObjectId;
                  }>,
                never
              >,
          ) => {
            // create array of event response objects to be created
            const eventResponseDocuments: {
              eventId: Schema.Types.ObjectId;
              userId?: Schema.Types.ObjectId;
              userPhoneNumber?: string;
              response: 'yes' | 'no' | 'undecided';
            }[] = event.inviteUsers.map((userId: Schema.Types.ObjectId) => {
              return {
                eventId: event._id,
                userId,
                response: 'undecided',
              };
            });
            event.inviteExtras.forEach((userPhoneNumber: string) => {
              eventResponseDocuments.push({
                eventId: event._id,
                userPhoneNumber,
                response: 'undecided',
              });
            });

            // insert event response documents into database and populate event
            Promise.all([
              // populate hostId
              event.populate([
                { path: 'hostId', select: 'firstName lastName username private profilePicture' },
                {
                  path: 'inviteUsers',
                  select: 'firstName lastName username private profilePicture',
                },
              ]),
              // create event response documents for each invited user
              EventResponse.insertMany(eventResponseDocuments, { ordered: false }),
            ]).then(() => {
              return resolve(
                EventMapper.IEventToDomain(
                  event as unknown as IEvent & {
                    hostId: {
                      _id: Schema.Types.ObjectId;
                      firstName: string;
                      lastName: string;
                      username: string;
                      private: boolean;
                      profilePicture: string;
                    };
                    inviteUsers: {
                      _id: Schema.Types.ObjectId;
                      firstName: string;
                      lastName: string;
                      username: string;
                      private: boolean;
                      profilePicture: string;
                    }[];
                  },
                ),
              );
            });
          },
        )
        .catch((err: MongooseError) => {
          // error saving the event
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }

  /**
   * Method to get an event
   * @param {string} eventId
   * @param {string} userId
   * @returns {Promise<EventTypes.EventDomain>} promise which resolves to the event domain object
   */
  public getEvent(eventId: string, userId: string): Promise<EventTypes.EventDomain> {
    return new Promise((resolve, reject) => {
      Event.findOne({
        _id: eventId,
        $or: [
          { hostId: userId },
          { inviteUsers: { $in: [userId] } },
          { inviteExtras: { $in: [userId] } },
        ],
      })
        .populate('hostId', 'firstName lastName username private profilePicture')
        .populate('inviteUsers', 'firstName lastName username private profilePicture')
        .lean()
        .exec()
        .then(
          (
            event: LeanDocument<
              IEvent &
                Required<{
                  _id: Schema.Types.ObjectId;
                }>
            > | null,
          ) => {
            if (!event) {
              // event not found
              Logger.error(
                createLog(
                  ErrorCode.EVENT_NOT_FOUND,
                  `Event ID: ${eventId}, User ID: ${userId}`,
                  'Event not found',
                ),
              );
              return reject(`Event with ${eventId} not found`);
            }
            return resolve(
              EventMapper.IEventToDomain(
                event as IEvent & {
                  hostId: {
                    _id: Schema.Types.ObjectId;
                    firstName: string;
                    lastName: string;
                    username: string;
                    private: boolean;
                    profilePicture: string;
                  };
                  inviteUsers: {
                    _id: Schema.Types.ObjectId;
                    firstName: string;
                    lastName: string;
                    username: string;
                    private: boolean;
                    profilePicture: string;
                  }[];
                },
              ),
            );
          },
        )
        .catch((err: MongooseError) => {
          // error saving the event
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }

  /**
   * Method to get all event responses for an event
   * @param {string} eventId
   * @returns {Promise<EventTypes.EventResponseDomain[]>} array of event response objects
   */
  public getEventResponses(eventId: string): Promise<EventTypes.EventResponseDomain[]> {
    return new Promise((resolve, reject) => {
      EventResponse.find({ eventId })
        .populate('userId', 'firstName lastName username profilePicture private')
        .lean()
        .exec()
        .then(
          (
            eventResponses: LeanDocument<
              IEventResponse &
                Required<{
                  _id: Schema.Types.ObjectId;
                }>
            >[],
          ) => {
            return resolve(
              eventResponses.map((eventResponse: IEventResponse) =>
                EventMapper.IEventResponseToDomain(
                  eventResponse as IEventResponse & {
                    userId: {
                      _id: Schema.Types.ObjectId;
                      firstName: string;
                      lastName: string;
                      username: string;
                      private: boolean;
                      profilePicture: string;
                    };
                  },
                ),
              ),
            );
          },
        )
        .catch((err: MongooseError) => {
          // error getting the event responses
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }

  /**
   * Method to update an event response
   * @param {string} eventId
   * @param {string} userId
   * @param {string} response
   * @returns {Promise<void>} promise which resolves is updated correctly
   */
  public updateEventResponse(eventId: string, userId: string, response: string): Promise<void> {
    return new Promise((resolve, reject) => {
      EventResponse.findOneAndUpdate(
        { eventId, userId },
        { response },
        { new: true, runValidators: true, upsert: true },
      )
        .then((eventResponse: IEventResponse | null) => {
          if (!eventResponse) {
            // event response not found
            Logger.error(
              createLog(
                ErrorCode.EVENT_NOT_FOUND,
                `Event Response for Event ID: ${eventId}, User ID: ${userId}`,
                'Event Response not found',
              ),
            );
            return reject(`Event Response for Event with ${eventId} not found`);
          }
          return resolve();
        })
        .catch((err: MongooseError) => {
          // error updating the event response
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }
}
