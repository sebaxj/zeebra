/*
 * Mongoose Invite Model
 */

import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';

// Invite interface
export interface IInvite {
  _id: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  inviteUsers: Schema.Types.ObjectId[];
  inviteNonUsers: string[];
  location: PostTypes.GeoJSONPoint;
  name: string;
  address: string;
  message: string;
  public: boolean;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
}

export const inviteSchema: Schema<IInvite> = new Schema<IInvite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    inviteUsers: { type: [Schema.Types.ObjectId], ref: 'users' },
    inviteNonUsers: { type: [String] },
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number, Number], required: true },
    },
    name: { type: String, required: true },
    address: { type: String, required: true },
    message: { type: String, required: true },
    public: { type: Boolean, required: true },
  },
  { timestamps: true },
);

// Post compound indexes
inviteSchema.index({ location: '2dsphere' });

// validate that the owner exists
inviteSchema.path('userId').validate(async (userId: Schema.Types.ObjectId) => {
  const user = await User.findById(userId);
  return user !== null;
}, 'User does not exist');

// validate that the inviteUsers exist
inviteSchema.path('inviteUsers').validate(async (inviteUsers: Schema.Types.ObjectId[]) => {
  const users = await User.find({ _id: { $in: inviteUsers } });
  return users.length === inviteUsers.length;
}, 'One or more inviteUsers do not exist');

// export so can be imported by other files
export const Invite: Model<IInvite> = model<IInvite>('invites', inviteSchema);
