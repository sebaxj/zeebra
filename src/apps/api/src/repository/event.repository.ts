import { HydratedDocument, MongooseError } from 'mongoose';
import EventMapper from '../mappers/event.mapper';
import { Event, IEvent } from '../models/event.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export default class EventRepository {
  eventMapper: EventMapper;

  constructor(eventMapper = new EventMapper()) {
    this.eventMapper = eventMapper;
  }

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
        .then((event: IEvent) => {
          return resolve(this.eventMapper.IEventToDomain(event));
        })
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
      Event.findOne({ _id: eventId, $or: [{ hostId: userId }, { inviteUsers: { $in: [userId] } }] })
        .then((event: IEvent | null) => {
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
          return resolve(this.eventMapper.IEventToDomain(event));
        })
        .catch((err: MongooseError) => {
          // error saving the event
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }
}
