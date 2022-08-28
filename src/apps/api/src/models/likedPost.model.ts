/*
 * Mongoose Liked Post Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { Post } from './post.model';
import { User } from './user.model';

// Liked Post interface
export interface ILikedPost {
  _id?: Schema.Types.ObjectId;
  postId: Schema.Types.ObjectId;
  owner: Schema.Types.ObjectId;
  likedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const likedPostSchema: Schema<ILikedPost> = new Schema<ILikedPost>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'posts', index: { unique: true } },
    owner: { type: Schema.Types.ObjectId, ref: 'users', index: true },
    likedById: { type: Schema.Types.ObjectId, ref: 'users', index: true },
  },
  { timestamps: true },
);

// Liked Post compound indexes
likedPostSchema.index({ likedById: 1, createdAt: -1 }, { unique: true });

// validate that the post exists
likedPostSchema.path('postId').validate(async (postId: Schema.Types.ObjectId) => {
  const user = await Post.findById(postId);
  return user !== null;
});

// validate that the username exists
likedPostSchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// export so can be imported by other files
export const LikedPost: Model<ILikedPost> = model<ILikedPost>('liked-posts', likedPostSchema);
