import { Schema, model, Model } from 'mongoose';
import { Field, ObjectType } from 'type-graphql';
import { ObjectIdScalar } from '../types/typegraphql.types';
import Users from './user.model';

@ObjectType()
export class ReportedUserEntity {
  @Field((type) => ID)
  public readonly id: string;

  @Field((type) => ObjectIdScalar)
  public userId: Schema.Types.ObjectId | string;

  @Field((type) => ObjectIdScalar)
  public reportedByUserId: Schema.Types.ObjectId | string;
}

const reportedUserSchema: Schema<ReportedUserEntity> = new Schema<ReportedUserEntity>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: false } },
    reportedByUserId: { type: Schema.Types.ObjectId, ref: 'users', index: true },
  },
  { timestamps: true },
);

// export so can be imported by other files
const ReportedUsers: Model<ReportedUserEntity> = model<ReportedUserEntity>(
  'reported-users',
  reportedUserSchema,
);
export default ReportedUsers;
