/*
 * Mongoose Reported Comment Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { Comment } from './comment.model';
import { User } from './user.model';

// Reported Comment interface
export interface IReportedComment {
  _id?: string;
  commentId: Schema.Types.ObjectId;
  reportedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const reportedCommentSchema: Schema<IReportedComment> = new Schema<IReportedComment>(
  {
    commentId: { type: Schema.Types.ObjectId, ref: 'comments', required: true, index: true },
    reportedById: { type: Schema.Types.ObjectId, ref: 'users', required: true },
  },
  { timestamps: true },
);

// Reported Comment compound indexes
reportedCommentSchema.index({ commentId: 1, reportedById: 1 }, { unique: true });

// validate that the owner exists
reportedCommentSchema.path('reportedById').validate(async (reportedById: Schema.Types.ObjectId) => {
  const user = await User.findById(reportedById);
  return user !== null;
});

// validate that the comment exists
reportedCommentSchema.path('commentId').validate(async (commentId: Schema.Types.ObjectId) => {
  const comment = await Comment.findById(commentId);
  return comment !== null;
});

// export so can be imported by other files
export const ReportedComment: Model<IReportedComment> = model<IReportedComment>(
  'reported-comments',
  reportedCommentSchema,
);
