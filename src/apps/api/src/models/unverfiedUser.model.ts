/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Model, CallbackError } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { IUser, User } from './user.model';
import { SALT_WORK_FACTOR } from '../utils/constants';

const userSchema: Schema<IUser> = new Schema<IUser>(
  {
    username: {
      type: String,
      lowercase: true,
      minlength: 3,
      maxlength: 20,
      required: true,
      index: { unique: true },
    },
    password: { type: String, minlength: 8, required: true },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phoneCountryCode: { type: String, required: false },
    phoneNumber: { type: String, required: false, unique: true },
    createdAt: { type: Date, default: Date.now, expires: '5m' },
  },
  { timestamps: true },
);

/*
 * username validators
 * username must contain at least 3 characters and less than 20 characters
 */
userSchema.path('username').validate(async (username: string): Promise<boolean> => {
  const usernameRegex = /(?=.{3,20})/;
  return usernameRegex.test(username);
}, 'Username must contains atleast 3 characters.');

userSchema.path('username').validate(async (username: string): Promise<boolean> => {
  // check that username doesn't already exist in the users collection
  const user: IUser | null = await User.findOne({ username });
  return !user;
}, 'Username already exists.');

/*
 * password validators
 * password must contains at least 8 characters, at least 1 lowercase letter,
 * 1 uppercase letter, 1 special character, and 1 number
 */
userSchema.path('password').validate(async (password: string): Promise<boolean> => {
  const passwordRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/;
  return passwordRegex.test(password);
}, 'Password must contain at least 8 characters, 1 lowercase letter, 1 uppercase letter, 1 special character, 1 number.');

/*
 * first name validators
 * first name must contain all letters or spaces or . or -
 */
userSchema.path('firstName').validate(async (firstName: string): Promise<boolean> => {
  const firstNameRegex = /(?=.{1,})^[a-zA-Z\s.-]+$/;
  return firstNameRegex.test(firstName);
}, 'First name must contain all letters.');

/*
 * last name validators
 * last name must contain all letters
 */
userSchema.path('lastName').validate(async (lastName: string): Promise<boolean> => {
  const lastNameRegex = /(?=.{1,})^[a-zA-Z\s.-]+$/;
  return lastNameRegex.test(lastName);
}, 'Last name must contain all letters.');

/*
 * phone country code validators
 * phone country code must contain a + sign and then all numbers
 */
userSchema.path('phoneCountryCode').validate(async (phoneCountryCode: string): Promise<boolean> => {
  const phoneCountryCodeRegex = /^\+[0-9]+$/;
  return phoneCountryCodeRegex.test(phoneCountryCode);
}, 'Phone country code must contain one + sign and all numbers.');

/*
 * phone number validators
 * phone number must contain all numbers
 */
userSchema.path('phoneNumber').validate(async (phoneNumber: string): Promise<boolean> => {
  const phoneNumberRegex = /^[0-9]+$/;
  return phoneNumberRegex.test(phoneNumber);
}, 'Phone number must contain all numbers.');

/*
 * pre-save mongoose hook to salt and hash the user password
 */
userSchema.pre<IUser>('save', function (next) {
  const user: any = this;

  // only hash the password if it has been modified (or is new)
  if (user.isModified('password') === true || user.isNew === true) {
    bcrypt.hash(user.password, SALT_WORK_FACTOR, (err: CallbackError | undefined, hash: string) => {
      if (err) {
        return next(err);
      }
      // override the clear-text password with the hashed one
      user.password = hash;
      next();
    });
  } else {
    return next();
  }
});

// export so can be imported by other files
export const UnverifiedUser: Model<IUser> = model<IUser>('unverified-user', userSchema);
