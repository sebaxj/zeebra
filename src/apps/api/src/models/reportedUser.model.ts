/*
 * Mongoose Reported User Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';

// Liked Post interface
export interface IReportedUser {
  _id?: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  reportedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const reportedUserSchema: Schema<IReportedUser> = new Schema<IReportedUser>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: true } },
    reportedById: { type: Schema.Types.ObjectId, ref: 'users', index: true },
  },
  { timestamps: true },
);

// reported user compound indexes
reportedUserSchema.index({ userId: 1, reportedById: 1 }, { unique: true });

// validate that the reported user exists
reportedUserSchema.path('userId').validate(async (userId: Schema.Types.ObjectId) => {
  const user = await User.findById(userId);
  return user !== null;
});

// validate that the reporting user exists
reportedUserSchema.path('reportedById').validate(async (reportedById: Schema.Types.ObjectId) => {
  const user = await User.findById(reportedById);
  return user !== null;
});

// export so can be imported by other files
export const ReportedUser: Model<IReportedUser> = model<IReportedUser>('reported-users', reportedUserSchema);
