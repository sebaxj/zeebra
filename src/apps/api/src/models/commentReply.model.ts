/*
 * Mongoose Comment Reply Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { Comment } from './comment.model';
import { User } from './user.model';

// Comment interface
export interface ICommentReply {
  _id?: string;
  text: string;
  owner: Schema.Types.ObjectId;
  commentId: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const commentReplySchema: Schema<ICommentReply> = new Schema<ICommentReply>(
  {
    text: { type: String, minlength: 1, required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    commentId: { type: Schema.Types.ObjectId, ref: 'comments', required: true, index: true },
  },
  { timestamps: true },
);

// validate that the owner exists
commentReplySchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// validate that the comment exists
commentReplySchema.path('commentId').validate(async (commentId: Schema.Types.ObjectId) => {
  const comment = await Comment.findById(commentId);
  return comment !== null;
});

// export so can be imported by other files
export const CommentReply: Model<ICommentReply> = model<ICommentReply>(
  'comment-reply',
  commentReplySchema,
);
