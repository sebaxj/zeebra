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
  commentId: Schema.Types.ObjectId;
  likedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const likedCommentSchema: Schema<ILikedComment> = new Schema<ILikedComment>(
  {
    commentId: { type: Schema.Types.ObjectId, ref: 'comments', required: true, index: true },
    likedById: { type: Schema.Types.ObjectId, ref: 'users', required: true },
  },
  { timestamps: true },
);

// validate that the comment exists
likedCommentSchema.path('commentId').validate(async (commentId: Schema.Types.ObjectId) => {
  const comment = await Comment.findById(commentId);
  return comment !== null;
});

// validate that the owner exists
likedCommentSchema.path('likedById').validate(async (likedById: Schema.Types.ObjectId) => {
  const user = await User.findById(likedById);
  return user !== null;
});

// export so can be imported by other files
export const LikedComment: Model<ILikedComment> = model<ILikedComment>(
  'liked-comments',
  likedCommentSchema,
);
