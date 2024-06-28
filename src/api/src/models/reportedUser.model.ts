import { Schema, model, Model, Types } from 'mongoose';
import { Field, ID, ObjectType } from 'type-graphql';
import { ObjectIdScalar } from '../types/typegraphql.types.js';
import { IReportedUser } from '../types/user.types.js';
import Users, { UserEntity } from './user.model.js';

@ObjectType()
export class ReportedUserEntity implements Partial<IReportedUser> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field((type) => ObjectIdScalar)
  public userId: Types.ObjectId;

  @Field((type) => ObjectIdScalar)
  public reportedByUserId: Types.ObjectId;
}

const reportedUserSchema: Schema<ReportedUserEntity> = new Schema<ReportedUserEntity>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users' },
    reportedByUserId: { type: Schema.Types.ObjectId, ref: 'users' },
  },
  { timestamps: true },
);

reportedUserSchema.index({ userId: 1, reportedUserSchema: 1 }, { unique: true });

reportedUserSchema.path('userId').validate(async (userId: Schema.Types.ObjectId) => {
  const user: UserEntity | null = await Users.findById(userId);
  return user !== null;
}, 'userId does not exist.');

// export so can be imported by other files
const ReportedUsers: Model<ReportedUserEntity> = model<ReportedUserEntity>(
  'reported-users',
  reportedUserSchema,
);
export default ReportedUsers;
