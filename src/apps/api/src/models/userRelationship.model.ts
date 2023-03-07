/*
 * Mongoose User Relationshipd Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';

// User Relationship interface
export interface IUserRelationship {
  _id?: Schema.Types.ObjectId;
  primaryUserId: Schema.Types.ObjectId;
  secondaryUserId: Schema.Types.ObjectId;
  pending: boolean;
  following: boolean;
  blocked: boolean;
  createdAt: Date;
  updatedAt: Date;
  __v?: number;
}

const userRelationshipSchema: Schema<IUserRelationship> = new Schema<IUserRelationship>(
  {
    primaryUserId: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: false } },
    secondaryUserId: { type: Schema.Types.ObjectId, ref: 'users', index: { unique: false } },
    pending: { type: Boolean, default: false },
    following: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// User Relationship compound indexes
userRelationshipSchema.index({ secondaryUserId: 1, pending: 1 }, { unique: false });
userRelationshipSchema.index({ primaryUserId: 1, secondaryUserId: 1 }, { unique: true });

// export the model
export const UserRelationship: Model<IUserRelationship> = model<IUserRelationship>(
  'user-relationships',
  userRelationshipSchema,
);
