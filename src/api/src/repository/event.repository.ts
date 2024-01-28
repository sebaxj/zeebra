import { HydratedDocument, LeanDocument, MongooseError, UpdateQuery } from 'mongoose';
import { Service } from 'typedi';
import Events, { EventEntity } from '../models/event.model';
import EventRSVPs, { EventRSVPEntity } from '../models/eventRsvp.model';
import { CreateEventDomain, IEvent, IEventRSVP } from '../types/event.types';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

@Service()
export default class EventRepository {
  public async createEvent(createEventDomain: CreateEventDomain): Promise<EventEntity> {
    return new Promise((resolve, reject) => {
      const newEventDocument: HydratedDocument<EventEntity> = new Events(createEventDomain);
      newEventDocument
        .save()
        .then((event: EventEntity) => {
          return resolve(event);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err));
          return reject(err);
        });
    });
  }

  public async getEventUnauthenticated(
    eventId: string,
    populateFields: string[] = [],
  ): Promise<IEvent> {
    return new Promise((resolve, reject) => {
      Events.findOne({
        _id: eventId,
        public: true,
      })
        .populate('hostId', populateFields.join(' '))
        .lean()
        .exec()
        .then((event: LeanDocument<EventEntity> | null) => {
          if (!event) {
            // event not found
            Logger.error(
              createLog(
                ErrorCode.EVENT_NOT_FOUND,
                `Event ID: ${eventId}, User is not authenticated`,
                'Event not found',
              ),
            );
            return reject(new Error(ErrorCode.EVENT_NOT_FOUND));
          }
          return resolve(event as IEvent);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }

  public async getEventAuthenticated(
    eventId: string,
    requestingUserId: string,
    populateFields: string[] = [],
  ): Promise<IEvent> {
    return new Promise((resolve, reject) => {
      Events.findOne({
        _id: eventId,
        $or: [
          { inviteUsers: { $in: [requestingUserId] } },
          { public: true },
          { hostId: requestingUserId },
        ],
      })
        .populate('hostId', populateFields.join(' '))
        .populate('inviteUsers', populateFields.join(' '))
        .lean()
        .exec()
        .then((event: LeanDocument<EventEntity> | null) => {
          if (!event) {
            // event not found
            Logger.error(
              createLog(
                ErrorCode.EVENT_NOT_FOUND,
                `Event ID: ${eventId}, User ID: ${requestingUserId}`,
                'Event not found',
              ),
            );
            return reject(new Error(ErrorCode.EVENT_NOT_FOUND));
          }
          return resolve(event as IEvent);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err.message));
          return reject(err.message);
        });
    });
  }

  public async getEventRSVPs(
    eventId: string,
    populateFields: string[] = [],
  ): Promise<IEventRSVP[]> {
    return new Promise((resolve, reject) => {
      EventRSVPs.find({ eventId })
        .populate('userId', populateFields.join(' '))
        .lean()
        .exec()
        .then((eventRSVPs: LeanDocument<EventRSVPEntity[]>) => {
          return resolve(eventRSVPs as IEventRSVP[]);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err));
          return reject(err);
        });
    });
  }

  public async updateEventResponse(
    eventId: string,
    response: string,
    userId: string,
  ): Promise<EventRSVPEntity> {
    return new Promise((resolve, reject) => {
      EventRSVPs.findOneAndUpdate(
        { eventId, userId },
        { response },
        { new: true, runValidators: true, upsert: true },
      )
        .then((eventResponse: EventRSVPEntity) => {
          return resolve(eventResponse);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err));
          return reject(err);
        });
    });
  }

  public async updateEvent(
    eventId: string,
    updates: UpdateQuery<EventEntity>,
    populateFields: string[] = [],
  ): Promise<IEvent> {
    return new Promise((resolve, reject) => {
      Events.findOneAndUpdate({ _id: eventId }, updates, {
        new: true,
        runValidators: true,
        upsert: false,
      })
        .populate('hostId', populateFields.join(' '))
        .populate('inviteUsers', populateFields.join(' '))
        .lean()
        .exec()
        .then((event: EventEntity | null) => {
          if (!event) {
            // event not found
            Logger.error(
              createLog(
                ErrorCode.EVENT_NOT_FOUND,
                `Event ID: ${eventId}, Updates: ${JSON.stringify(updates)}`,
                'Event not found',
              ),
            );
            return reject(new Error(ErrorCode.EVENT_NOT_FOUND));
          }
          return resolve(event as IEvent);
        })
        .catch((err: MongooseError) => {
          Logger.error(createLog(ErrorCode.MONGOOSE_ERROR, err.name, err));
          return reject(err);
        });
    });
  }
}
