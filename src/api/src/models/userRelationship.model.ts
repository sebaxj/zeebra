import { Schema, model, Model, CallbackError, Types } from 'mongoose';
import { Field, ID, ObjectType } from 'type-graphql';
import { ObjectIdScalar } from '../types/typegraphql.types.js';
import { IUserRelationship } from '../types/user.types.js';
import Users from './user.model.js';

@ObjectType()
export class UserRelationshipEntity implements Partial<IUserRelationship> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field((type) => ObjectIdScalar)
  public primaryUserId: Types.ObjectId;

  @Field((type) => ObjectIdScalar)
  public secondaryUserId: Types.ObjectId;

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

// validate that both users exist
userRelationshipSchema.pre<UserRelationshipEntity>('validate', async (next) => {
  // eslint-disable-next-line
  const userRelationship: UserRelationshipEntity = this as unknown as UserRelationshipEntity;

  Promise.allSettled([
    Users.findById(userRelationship.primaryUserId),
    Users.findById(userRelationship.secondaryUserId),
  ])
    .then((response) => {
      if (response[0].status === 'rejected') {
        next(new Error('primaryUser does not exist.'));
      }
      if (response[1].status === 'rejected') {
        next(new Error('secondaryUser does not exist.'));
      }

      next();
    })
    .catch((err: CallbackError) => {
      next(err);
    });
});

const UserRelationships: Model<UserRelationshipEntity> = model<UserRelationshipEntity>(
  'user-relationships',
  userRelationshipSchema,
);
export default UserRelationships;
