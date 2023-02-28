/*
 * Mongoose Liked Comment Reply Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';
import { CommentReply } from './commentReply.model';

// Liked Comment interface
export interface ILikedCommentReply {
  _id?: string;
  commentReplyId: Schema.Types.ObjectId;
  likedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const likedCommentReplySchema: Schema<ILikedCommentReply> = new Schema<ILikedCommentReply>(
  {
    commentReplyId: {
      type: Schema.Types.ObjectId,
      ref: 'comment-reply',
      required: true,
      index: true,
    },
    likedById: { type: Schema.Types.ObjectId, ref: 'users', required: true },
  },
  { timestamps: true },
);

// validate that the comment exists
likedCommentReplySchema
  .path('commentReplyId')
  .validate(async (commentReplyId: Schema.Types.ObjectId) => {
    const commentReply = await CommentReply.findById(commentReplyId);
    return commentReply !== null;
  });

// validate that the owner exists
likedCommentReplySchema.path('likedById').validate(async (likedById: Schema.Types.ObjectId) => {
  const user = await User.findById(likedById);
  return user !== null;
});

// export so can be imported by other files
export const LikedCommentReply: Model<ILikedCommentReply> = model<ILikedCommentReply>(
  'liked-comment-reply',
  likedCommentReplySchema,
);
