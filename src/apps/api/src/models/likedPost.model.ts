/*
 * Mongoose Liked Post Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';

// Liked Post interface
export interface ILikedPost {
  _id: Schema.Types.ObjectId;
  postId: Schema.Types.ObjectId;
  likedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const likedPostSchema: Schema<ILikedPost> = new Schema<ILikedPost>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'posts', index: { unique: false } },
    likedById: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: false } },
  },
  { timestamps: true },
);

// validate that the username exists
likedPostSchema.path('likedById').validate(async (likedById: Schema.Types.ObjectId) => {
  const user = await User.findById(likedById);
  return user !== null;
});

// export so can be imported by other files
export const LikedPost: Model<ILikedPost> = model<ILikedPost>('liked-posts', likedPostSchema);
