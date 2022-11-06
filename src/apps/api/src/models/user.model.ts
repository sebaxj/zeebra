/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Model, CallbackError } from 'mongoose';
import * as bcrypt from 'bcrypt';
const SALT_WORK_FACTOR = 14;

// User interface
export interface IUser {
  _id: Schema.Types.ObjectId;
  profilePicture?: string;
  username?: string;
  password?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  location?: string;
  private?: boolean;
  verified?: boolean;
  confirmed?: boolean;
  phoneCountryCode?: string;
  phoneNumber?: string;
  previousUsernames?: string[];
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

const userSchema: Schema<IUser> = new Schema<IUser>(
  {
    profilePicture: { type: String, default: 'https://the-map-project-profile-picture.s3.amazonaws.com/default' },
    username: { type: String, lowercase: true, minlength: 3, required: true, index: { unique: true } },
    password: { type: String, minlength: 8, required: true },
    email: { type: String, lowercase: true, required: true, unique: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    location: { type: String, required: false },
    private: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    confirmed: { type: Boolean, default: false },
    phoneCountryCode: { type: String, required: false },
    phoneNumber: { type: String, required: false },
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

// pre-save Mongoose Hook to salt and hash the user password
userSchema.pre<IUser>('save', function (next) {
  let user: any = this;

  // only hash the password if it has been modified (or is new)
  if (user.isModified('password') === true || user.isNew === true) {
    bcrypt.hash(user.password, SALT_WORK_FACTOR, (err: CallbackError | undefined, hash: string) => {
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
export const User: Model<IUser> = model<IUser>('users', userSchema);
