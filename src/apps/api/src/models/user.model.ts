/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
const SALT_WORK_FACTOR: number = 14;

// User interface
export interface UserInterface {
    _id?: Types.ObjectId;
    username: String;
    password: String;
    email: String;
    firstName: String;
    lastName: String;
    location: String;
    private: Boolean;
    phoneCountryCode: String;
    phoneNumber: String;
    jsonWebToken: String;
    blockedUsers: Types.ObjectId[];
    followRequests: Types.ObjectId[];
    following: Types.ObjectId[];
    followers: Types.ObjectId[];
    likedPosts: Types.ObjectId[];
    savedPosts: Types.ObjectId[];
    previousUsernames: String[];
    createdAt?: Date;
    updatedAt?: Date;
    __v?: Number;
}

const userSchema: Schema<UserInterface> = new Schema<UserInterface>(
    {
        username: { type: String, lowercase: true, minlength: 3, required: true, unique: true },
        password: { type: String, minlength: 8, required: true },
        email: { type: String, lowercase: true, required: true, unique: true },
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        location: { type: String, required: false },
        private: { type: Boolean, default: false },
        phoneCountryCode: { type: String, required: false },
        phoneNumber: { type: String, required: false },
        jsonWebToken: { type: String, required: false },
        blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }],
        followRequests: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }],
        following: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }],
        followers: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }],
        likedPosts: [{ type: Schema.Types.ObjectId, ref: 'Post', default: [] }],
        savedPosts: [{ type: Schema.Types.ObjectId, ref: 'Post', default: [] }],
        previousUsernames: { type: [String], default: [] },
    },
    { timestamps: true },
);

// pre-save Mongoose Hook to salt and hash the user password
userSchema.pre<UserInterface>('save', function (next) {
    let user: any = this;

    // only hash the password if it has been modified (or is new)
    if (user.isModified('password') || user.isNew) {
        bcrypt.hash(user.password, SALT_WORK_FACTOR, (err: any, hash: string) => {
            if (err) {
                return next(err);
            }
            // override the cleartext password with the hashed one
            user.password = hash;
            next();
        });
    } else {
        return next();
    }
});

// export so can be imported by other files
export const User: Model<UserInterface> = model<UserInterface>('users', userSchema);
