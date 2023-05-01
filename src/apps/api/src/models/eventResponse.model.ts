/*
 * Mongoose EventResponse Model
 */

import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';
import { Event } from './event.model';

// Invite interface
export interface IEventResponse {
  _id: Schema.Types.ObjectId;
  eventId: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  userPhoneNumber: string;
  response: 'yes' | 'no' | 'undecided';
  createdAt: Date;
  updatedAt: Date;
  __v: number;
}

export const eventResponseSchema: Schema<IEventResponse> = new Schema<IEventResponse>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'events', required: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'users',
      default: null,
    },
    userPhoneNumber: {
      type: String,
      default: '',
    },
    response: { type: String, enum: ['yes', 'no', 'undecided'], required: true },
  },
  { timestamps: true },
);

// validate that atleast one of userId or userPhoneNumber is set
eventResponseSchema.pre('validate', async function (next) {
  if (!this.userId && !this.userPhoneNumber) {
    next(new Error('userId or userPhoneNumber must be set'));
  } else if (this.userId) {
    const user = await User.findById(this.userId);
    if (!user) {
      next(new Error('User does not exist'));
    }
  }
  next();
});

// validate that the event exists
eventResponseSchema.path('eventId').validate(async (eventId: Schema.Types.ObjectId) => {
  const event = await Event.findById(eventId);
  return event !== null;
}, 'One or more inviteUsers do not exist');

// export so can be imported by other files
export const EventResponse: Model<IEventResponse> = model<IEventResponse>(
  'event-response',
  eventResponseSchema,
);
