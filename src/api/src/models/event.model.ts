import { Schema, model, Model, Types } from 'mongoose';
import { Field, GraphQLISODateTime, ID, ObjectType } from 'type-graphql';
import { GeoJSON } from '../types/event.types.js';
import type { IEvent } from '../types/event.types.js';
import { ObjectIdScalar } from '../types/typegraphql.types.js';
import Users, { UserEntity } from './user.model.js';

@ObjectType()
export class EventEntity implements Partial<IEvent> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field((type) => ObjectIdScalar)
  public hostId: Types.ObjectId;

  @Field((type) => GeoJSON)
  public location: GeoJSON;

  @Field((type) => GraphQLISODateTime)
  public time: Date;

  @Field()
  public description: string;

  @Field()
  public address: string;

  @Field()
  public public: boolean;
}

const eventSchema: Schema<EventEntity> = new Schema<EventEntity>(
  {
    hostId: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    location: {
      type: { type: String, enum: ['Point'], required: true },
      coordinates: { type: [Number, Number], required: true },
    },
    time: { type: Date, default: Date.now },
    description: { type: String },
    address: { type: String, required: true },
    public: { type: Boolean, required: true },
  },
  { timestamps: true },
);

// Event compound indexes
eventSchema.index({ location: '2dsphere' });

// validate that the host exists
eventSchema.path('hostId').validate(async (hostId: Schema.Types.ObjectId) => {
  const user: UserEntity | null = await Users.findById(hostId);
  return user !== null;
}, 'hostId does not exist.');

const Events: Model<EventEntity> = model<EventEntity>('events', eventSchema);
export default Events;
