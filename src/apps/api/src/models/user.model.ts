/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Types } from 'mongoose';

// User interface
export interface UserInterface {
    username: string;
    password: string;
    email: string;
    firstName: string;
    lastName: string;
    location: string;
    following: Types.ObjectId[];
    followers: Types.ObjectId[];
    likedPosts: Types.ObjectId[];
    savedPosts: Types.ObjectId[];
}

const userSchema = new Schema<UserInterface>(
    {
        username: { type: String, required: true },
        password: { type: String, required: true }, // TODO: hash and salt password
        email: { type: String, required: true },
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
