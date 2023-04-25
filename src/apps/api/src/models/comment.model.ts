/*
 * Mongoose Comment Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { Post } from './post.model';
import { User } from './user.model';

// Comment interface
export interface IComment {
  _id: Schema.Types.ObjectId;
  text: string;
  owner: Schema.Types.ObjectId;
  postId: Schema.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const commentSchema: Schema<IComment> = new Schema<IComment>(
  {
    text: { type: String, minlength: 1, required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'users', required: true },
    postId: { type: Schema.Types.ObjectId, ref: 'posts', required: true, index: true },
  },
  { timestamps: true },
);

// validate that the owner exists
commentSchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// validate that the post exists
commentSchema.path('postId').validate(async (postId: Schema.Types.ObjectId) => {
  const user = await Post.findById(postId);
  return user !== null;
});

// export so can be imported by other files
export const Comment: Model<IComment> = model<IComment>('comments', commentSchema);
