/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Types } from 'mongoose';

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
        password: { type: String, required: true }, // TODO: hash and salt password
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

// export so can be imported by other files
export const User = model<UserInterface>('users', userSchema);
