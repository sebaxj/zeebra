/*
 * Mongoose Reported Post Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';

// Liked Post interface
export interface IReportedPost {
  _id: Schema.Types.ObjectId;
  postId: Schema.Types.ObjectId;
  reportedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const reportedPostSchema: Schema<IReportedPost> = new Schema<IReportedPost>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'posts', index: { unique: false } },
    reportedById: { type: Schema.Types.ObjectId, ref: 'users', index: true },
  },
  { timestamps: true },
);

// Liked Post compound indexes
reportedPostSchema.index({ postId: 1, reportedById: 1 }, { unique: true });

// validate that the username exists
reportedPostSchema.path('reportedById').validate(async (reportedById: Schema.Types.ObjectId) => {
  const user = await User.findById(reportedById);
  return user !== null;
});

// export so can be imported by other files
export const ReportedPost: Model<IReportedPost> = model<IReportedPost>(
  'reported-posts',
  reportedPostSchema,
);
