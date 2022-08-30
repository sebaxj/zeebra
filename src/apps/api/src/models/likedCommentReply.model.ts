/*
 * Mongoose Liked Comment Reply Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';
import { Comment } from './comment.model';

// Liked Comment interface
export interface ILikedCommentReply {
  _id?: string;
  owner: Schema.Types.ObjectId;
  commentReplyId: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const likedCommentReplySchema: Schema<ILikedCommentReply> = new Schema<ILikedCommentReply>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    commentReplyId: { type: Schema.Types.ObjectId, ref: 'comments', required: true, index: true },
  },
  { timestamps: true },
);

// validate that the owner exists
likedCommentReplySchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// validate that the comment exists
likedCommentReplySchema.path('commentReplyId').validate(async (commentReplyId: Schema.Types.ObjectId) => {
  const comment = await Comment.findById(commentReplyId);
  return comment !== null;
});

// export so can be imported by other files
export const LikedCommentReply: Model<ILikedCommentReply> = model<ILikedCommentReply>(
  'liked-comment-reply',
  likedCommentReplySchema,
);
