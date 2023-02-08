/*
 * Mongoose Post Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';
import { User } from './user.model';

// Post interface
export interface IPost {
  _id: Schema.Types.ObjectId;
  mediaKey: string;
  owner: Schema.Types.ObjectId;
  caption: string;
  location: PostTypes.GeoJSONPoint;
  tags: string[];
  taggedUsers: Schema.Types.ObjectId[];
  privacy: string;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const postSchema: Schema<IPost> = new Schema<IPost>(
  {
    mediaKey: { type: String, required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'users', required: true, index: { unique: false } },
    caption: { type: String, required: false, default: '' },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
      },
      coordinates: {
        type: [Number, Number],
        required: true,
      },
    },
    tags: { type: [String], required: true, min: 1, lowercase: true },
    taggedUsers: { type: [Schema.Types.ObjectId], ref: 'users', required: false },
    privacy: {
      type: String,
      required: true,
      enum: ['public', 'draft'],
      default: 'public',
    },
  },
  { timestamps: true },
);

// Post compound indexes
// TODO: fill out neccessary indexes
// postSchema.index({ location: 1, owner: 1 }, { unique: false });
// postSchema.index({ location: 1, owner: 1, tags: 1 }, { unique: false });
// postSchema.index({ location: 1, owner: 1, taggedUsers: 1 }, { unique: false });
// postSchema.index({ location: 1, tags: 1 }, { unique: false });
// postSchema.index({ location: 1, taggedUsers: 1 }, { unique: false });

// validate that the owner exists
postSchema.path('owner').validate(async (owner: Schema.Types.ObjectId) => {
  const user = await User.findById(owner);
  return user !== null;
});

// export so can be imported by other files
export const Post: Model<IPost> = model<IPost>('posts', postSchema);
