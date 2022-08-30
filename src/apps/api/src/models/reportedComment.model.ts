/*
 * Mongoose Reported Comment Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { Comment } from './post.model';
import { User } from './user.model';

// Reported Comment interface
export interface IReportedComment {
  _id?: string;
  owner: Schema.Types.ObjectId;
  commentId: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const reportedCommentSchema: Schema<IReportedComment> = new Schema<IReportedComment>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    commentId: { type: Schema.Types.ObjectId, ref: 'comments', required: true, index: true },
  },
  { timestamps: true },
);

// validate that the owner exists
reportedCommentSchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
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
