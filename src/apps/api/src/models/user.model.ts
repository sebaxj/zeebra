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

// username validators
// username must contains atleast 3 characters and atleast one letter
userSchema.path('username').validate(async (username: string) => {
    const usernameRegex = /(?=.{3,})(?=.*[a-zA-Z])/;
    return usernameRegex.test(username);
}, 'Username must contains atleast 3 characters and atleast one letter');

// password validators
// password must contains atleast 8 characters
// Additionally, the password must contain atleast
// one lowercase letter, one uppercase number,
// one special character, and one number
userSchema.path('password').validate(async (password: string) => {
    const passwordRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/;
    return passwordRegex.test(password);
}, 'Password must contains atleast 8 characters and atleast one letter and special character and number');

// email validators
// email must be valid
userSchema.path('email').validate(async (email: string) => {
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    return emailRegex.test(email);
}, 'Email must be valid');

// firstName validators
// firstName must contain all letters
userSchema.path('firstName').validate(async (firstName: string) => {
    const firstNameRegex = /(?=.{1,})^[a-zA-Z]+$/;
    return firstNameRegex.test(firstName);
}, 'First name must contain all letters');

// lastName validators
// lastName must contain all letters
userSchema.path('lastName').validate(async (lastName: string) => {
    const lastNameRegex = /(?=.{1,})^[a-zA-Z]+$/;
    return lastNameRegex.test(lastName);
}, 'Last name must contain all letters');

// phoneCountryCode validators
// phoneCountryCode must contain one + sign and all numbers
userSchema.path('phoneCountryCode').validate(async (phoneCountryCode: string) => {
    const phoneCountryCodeRegex = /^\+[0-9]+$/;
    return phoneCountryCodeRegex.test(phoneCountryCode);
}, 'Phone country code must contain one + sign and all numbers');

// phoneNumber validators
// phoneNumber must contain all numbers
userSchema.path('phoneNumber').validate(async (phoneNumber: string) => {
    const phoneNumberRegex = /^[0-9]+$/;
    return phoneNumberRegex.test(phoneNumber);
}, 'Phone number must contain all numbers');

// blockedUsers validators
// blockedUsers must be an array of ObjectIds
userSchema.path('blockedUsers').validate(async (blockedUsers: Types.ObjectId[]) => {
    return blockedUsers.every((blockedUser: Types.ObjectId) => {
        return Types.ObjectId.isValid(blockedUser);
    }, 'Blocked users must be an array of ObjectIds');
}, 'Blocked users must be an array of ObjectIds');

// followRequests validators
// followRequests must be an array of ObjectIds
userSchema.path('followRequests').validate(async (followRequests: Types.ObjectId[]) => {
    return followRequests.every((followRequest: Types.ObjectId) => {
        return Types.ObjectId.isValid(followRequest);
    }, 'Follow requests must be an array of ObjectIds');
}, 'Follow requests must be an array of ObjectIds');

// following validators
// following must be an array of ObjectIds
userSchema.path('following').validate(async (following: Types.ObjectId[]) => {
    return following.every((followingUser: Types.ObjectId) => {
        return Types.ObjectId.isValid(followingUser);
    }, 'Following must be an array of ObjectIds');
}, 'Following must be an array of ObjectIds');

// followers validators
// followers must be an array of ObjectIds
userSchema.path('followers').validate(async (followers: Types.ObjectId[]) => {
    return followers.every((follower: Types.ObjectId) => {
        return Types.ObjectId.isValid(follower);
    }, 'Followers must be an array of ObjectIds');
}, 'Followers must be an array of ObjectIds');

// TODO: likedPosts validators
// TODO: savedPosts validators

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
