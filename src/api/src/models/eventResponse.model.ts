import { Schema, model, Model } from 'mongoose';
import { EventResponseEntity } from 'zeebra-types';
import Users from './user.model';
import Events from './event.model';

const eventResponseSchema: Schema<EventResponseEntity> = new Schema<EventResponseEntity>(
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
eventResponseSchema.pre('validate', async (next) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const eventResponse: any = this;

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
    .catch((err) => {
      next(err);
    });
});

const EventResponses: Model<EventResponseEntity> = model<EventResponseEntity>(
  'event-response',
  eventResponseSchema,
);
export default EventResponses;
