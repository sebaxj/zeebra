import { Schema, model, Model, CallbackError, Types } from 'mongoose';
import Users from './user.model';
import Events from './event.model';
import { Field, ID, ObjectType } from 'type-graphql';
import { ObjectIdScalar } from '../types/typegraphql.types';
import type { IEventRSVP } from '../types/event.types';

@ObjectType()
export class EventRSVPEntity implements Partial<IEventRSVP> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field((type) => ObjectIdScalar)
  public eventId: Types.ObjectId;

  @Field((type) => ObjectIdScalar)
  public userId: Types.ObjectId;

  @Field()
  public response: string;
}

const eventResponseSchema: Schema<EventRSVPEntity> = new Schema<EventRSVPEntity>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'events', required: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'users',
      default: null,
    },
    response: { type: String, enum: ['yes', 'no', 'undecided'], required: true },
  },
  { timestamps: true },
);

// validate that userId is a registered user and eventId is a valid event
eventResponseSchema.pre<EventRSVPEntity>('validate', async (next) => {
  // eslint-disable-next-line
  const eventResponse: EventRSVPEntity = this as unknown as EventRSVPEntity;

  Promise.allSettled([Users.findById(eventResponse.userId), Events.findById(eventResponse.eventId)])
    .then((response) => {
      if (response[0].status === 'rejected') {
        next(new Error('User does not exist.'));
      }
      if (response[1].status === 'rejected') {
        next(new Error('Event does not exist.'));
      }

      next();
    })
    .catch((err: CallbackError) => {
      next(err);
    });
});

const EventRSVPs: Model<EventRSVPEntity> = model<EventRSVPEntity>(
  'event-rsvps',
  eventResponseSchema,
);
export default EventRSVPs;
