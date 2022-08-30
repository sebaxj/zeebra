/*
 * Mongoose Liked Comment Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';
import { Comment } from './comment.model';

// Liked Comment interface
export interface ILikedComment {
  _id?: string;
  owner: Schema.Types.ObjectId;
  commentId: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const likedCommentSchema: Schema<ILikedComment> = new Schema<ILikedComment>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    commentId: { type: Schema.Types.ObjectId, ref: 'comments', required: true, index: true },
  },
  { timestamps: true },
);

// validate that the owner exists
likedCommentSchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// validate that the comment exists
likedCommentSchema.path('commentId').validate(async (commentId: Schema.Types.ObjectId) => {
  const comment = await Comment.findById(commentId);
  return comment !== null;
});

// export so can be imported by other files
export const LikedComment: Model<ILikedComment> = model<ILikedComment>('liked-comments', likedCommentSchema);
