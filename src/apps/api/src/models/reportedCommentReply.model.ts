/*
 * Mongoose Reported Comment Reply Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { CommentReply } from './commentReply.model';
import { User } from './user.model';

// Liked Post interface
export interface IReportedCommentReply {
  _id?: Schema.Types.ObjectId;
  commentReplyId: Schema.Types.ObjectId;
  owner: Schema.Types.ObjectId;
  reportedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const reportedCommentReplySchema: Schema<IReportedCommentReply> = new Schema<IReportedCommentReply>(
  {
    commentReplyId: { type: Schema.Types.ObjectId, ref: 'posts', index: { unique: true } },
    owner: { type: Schema.Types.ObjectId, ref: 'users', index: true },
    reportedById: { type: Schema.Types.ObjectId, ref: 'users', index: true },
  },
  { timestamps: true },
);

// Liked Post compound indexes
reportedCommentReplySchema.index({ reportedById: 1, createdAt: -1 }, { unique: true });

// validate that the post exists
reportedCommentReplySchema.path('commentReplyId').validate(async (commentReplyId: Schema.Types.ObjectId) => {
  const user = await CommentReply.findById(commentReplyId);
  return user !== null;
});

// validate that the username exists
reportedCommentReplySchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// export so can be imported by other files
export const ReportedCommentReply: Model<IReportedCommentReply> = model<IReportedCommentReply>(
  'reported-comment-reply',
  reportedCommentReplySchema,
);
