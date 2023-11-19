import { Schema, model, Model } from 'mongoose';
import { EventEntity, UserEntity } from 'zeebra-types';
import Users from './user.model';

const eventSchema: Schema<EventEntity> = new Schema<EventEntity>(
  {
    hostId: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    inviteUsers: { type: [Schema.Types.ObjectId], ref: 'users' },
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

// Event compound indexes
eventSchema.index({ location: '2dsphere' });

// validate that the host exists
eventSchema.path('hostId').validate(async (hostId: Schema.Types.ObjectId) => {
  const user: typeof Users | null = await Users.findById(hostId);
  return user !== null;
}, 'hostId does not exist.');

// validate that the inviteUsers exist
eventSchema.path('inviteUsers').validate(async (inviteUsers: Schema.Types.ObjectId[]) => {
  const users: (typeof Users)[] = await Users.find({ _id: { $in: inviteUsers } });
  return users.length === inviteUsers.length;
}, 'One or more inviteUsers do not exist.');

const Events: Model<EventEntity> = model<EventEntity>('events', eventSchema);
export default Events;
