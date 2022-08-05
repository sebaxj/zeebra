/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Types, HydratedDocument } from 'mongoose';
import { SALT_WORK_FACTOR } from '../utils/constants';
const bcrypt = require('bcrypt');

// TODO: add password method as a static and add interface for the static method

// User interface
export interface UserInterface {
    _id?: Types.ObjectId;
    username: String;
    password: String;
    email: String;
    firstName: String;
    lastName: String;
    location: String;
    following: Types.ObjectId[];
    followers: Types.ObjectId[];
    likedPosts: Types.ObjectId[];
    savedPosts: Types.ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
    __v?: Number;
}

const userSchema: Schema = new Schema<UserInterface>(
    {
        username: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        email: { type: String, required: true, unique: true },
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        location: { type: String, required: true },
        following: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }],
        followers: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }],
        likedPosts: [{ type: Schema.Types.ObjectId, ref: 'Post', default: [] }],
        savedPosts: [{ type: Schema.Types.ObjectId, ref: 'Post', default: [] }],
    },
    { timestamps: true },
);

// pre-save Mongoose Hook to salt and hash the user password
userSchema.pre('save', (next) => {
    const user: HydratedDocument<UserInterface> = this;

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
export const User = model<UserInterface>('users', userSchema);
