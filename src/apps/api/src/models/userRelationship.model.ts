import { Schema, model, Model } from 'mongoose';
import { Field, ID, ObjectType } from 'type-graphql';
import { ObjectIdScalar } from '../types/typegraphql.types';

@ObjectType()
export class UserRelationshipEntity {
  @Field((type) => ID)
  public readonly id: string;

  @Field((type) => ObjectIdScalar)
  public primaryUserId: Schema.Types.ObjectId | string;

  @Field((type) => ObjectIdScalar)
  public secondaryUserId: Schema.Types.ObjectId | string;

  @Field()
  public following: boolean;

  @Field()
  public blocked: boolean;
}

const userRelationshipSchema: Schema<UserRelationshipEntity> = new Schema<UserRelationshipEntity>(
  {
    primaryUserId: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: false } },
    secondaryUserId: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: false } },
    following: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// User Relationship compound indexes
userRelationshipSchema.index({ primaryUserId: 1, secondaryUserId: 1 }, { unique: true });

const UserRelationships: Model<UserRelationshipEntity> = model<UserRelationshipEntity>(
  'user-relationships',
  userRelationshipSchema,
);
export default UserRelationships;
