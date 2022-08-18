/*
 * Mongoose User Relationshipd Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';

// User Relationship interface
export interface UserRelationshipInterface {
  _id?: Schema.Types.ObjectId;
  primaryUserId: Schema.Types.ObjectId;
  secondaryUserId: Schema.Types.ObjectId;
  pending: boolean;
  following: boolean;
  blocked: boolean;
  createdAt: Date;
  updatedAt: Date;
  __v?: Number;
}

const userRelationshipSchema: Schema<UserRelationshipInterface> = new Schema<UserRelationshipInterface>(
  {
    primaryUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    secondaryUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    pending: { type: Boolean, default: false },
    following: { type: Boolean, default: false },
    blocked: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// User Relationship compound indexs
userRelationshipSchema.index({ primaryUserId: 1, updatedAt: -1 }, { unique: true });
userRelationshipSchema.index({ secondaryUserId: 1, updatedAt: -1 }, { unique: true });
userRelationshipSchema.index({ secondaryUserId: 1, pending: 1 }, { unique: true });
userRelationshipSchema.index({ primaryUserId: 1, secondaryUserId: 1 }, { unique: true });

// export the model
export const UserRelationship: Model<UserRelationshipInterface> = model<UserRelationshipInterface>(
  'user-relationships',
  userRelationshipSchema,
);
