/*
 * Mongoose Saved Post Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { Post } from './post.model';
import { User } from './user.model';

// Liked Post interface
export interface ISavedPost {
  _id?: Schema.Types.ObjectId;
  postId: Schema.Types.ObjectId;
  savedById: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const savedPostSchema: Schema<ISavedPost> = new Schema<ISavedPost>(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'posts', index: { unique: true } },
    savedById: { type: Schema.Types.ObjectId, ref: 'users', index: true },
  },
  { timestamps: true },
);

// validate that the post exists
savedPostSchema.path('postId').validate(async (postId: Schema.Types.ObjectId) => {
  const user = await Post.findById(postId);
  return user !== null;
});

// validate that the username exists
savedPostSchema.path('savedById').validate(async (savedById: Schema.Types.ObjectId) => {
  const user = await User.findById(savedById);
  return user !== null;
});

// export so can be imported by other files
export const SavedPost: Model<ISavedPost> = model<ISavedPost>('saved-posts', savedPostSchema);
