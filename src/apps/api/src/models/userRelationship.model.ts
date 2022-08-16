/*
 * Mongoose User Relationshipd Model
 */

// import packages
import { Schema, model, Model, Types } from 'mongoose';

// User Relationship interface
export interface UserRelationshipInterface {
    _id?: Types.ObjectId;
    primaryUserId: Types.ObjectId;
    secondaryUserId: Types.ObjectId;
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

// validate that primaryUserId is a valid user id
userRelationshipSchema.path('primaryUserId').validate(async (primaryUserId: Types.ObjectId) => {
    return Types.ObjectId.isValid(primaryUserId);
}, 'Primary user id is not a valid user id');

// validate that secondaryUserId is a valid user id
userRelationshipSchema.path('secondaryUserId').validate(async (secondaryUserId: Types.ObjectId) => {
    return Types.ObjectId.isValid(secondaryUserId);
}, 'Secondary user id is not a valid user id');

// validate primaryUserId and secondaryUserId are not the same
userRelationshipSchema.pre('save', async function (next: Function) {
    if (this.primaryUserId.equals(this.secondaryUserId)) {
        return next('Primary user id and secondary user id cannot be the same');
    }
});

// export the model
export const UserRelationship: Model<UserRelationshipInterface> = model<UserRelationshipInterface>(
    'user-relationships',
    userRelationshipSchema,
);
