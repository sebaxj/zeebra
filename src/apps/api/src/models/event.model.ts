/*
 * Mongoose Invite Model
 */

import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';

// Invite interface
export interface IEvent {
  _id: Schema.Types.ObjectId;
  type: 'invite' | 'event';
  hostId: Schema.Types.ObjectId;
  inviteUsers: Schema.Types.ObjectId[];
  inviteExtras: string[];
  location: PostTypes.GeoJSONPoint;
  time: Date;
  name: string;
  address: string;
  description: string;
  public: boolean;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
}

export const eventSchema: Schema<IEvent> = new Schema<IEvent>(
  {
    type: { type: String, enum: ['invite', 'event'], required: true },
    hostId: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    inviteUsers: { type: [Schema.Types.ObjectId], ref: 'users' },
    inviteExtras: { type: [String], default: [] },
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number, Number], required: true },
    },
    time: { type: Date, default: Date.now },
    name: { type: String, required: true },
    address: { type: String, required: true },
    description: { type: String, required: true },
    public: { type: Boolean, required: true },
  },
  { timestamps: true },
);

// Post compound indexes
eventSchema.index({ location: '2dsphere' });

// validate that the owner exists
eventSchema.path('hostId').validate(async (hostId: Schema.Types.ObjectId) => {
  const user = await User.findById(hostId);
  return user !== null;
}, 'User does not exist');

// validate that the inviteUsers exist
eventSchema.path('inviteUsers').validate(async (inviteUsers: Schema.Types.ObjectId[]) => {
  const users = await User.find({ _id: { $in: inviteUsers } });
  return users.length === inviteUsers.length;
}, 'One or more inviteUsers do not exist');

// export so can be imported by other files
export const Event: Model<IEvent> = model<IEvent>('events', eventSchema);
