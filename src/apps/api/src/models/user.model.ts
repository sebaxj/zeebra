/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Model, CallbackError } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { DEFAULT_PROFILE_PICTURE_URL, SALT_WORK_FACTOR } from '../utils/constants';

// User interface
export interface IUser {
  _id: string;
  profilePicture?: string;
  username?: string;
  password?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  private?: boolean;
  verified?: boolean;
  googleAuth?: boolean;
  phoneCountryCode?: string;
  phoneNumber?: string;
  previousUsernames?: string[];
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

const userSchema: Schema<IUser> = new Schema<IUser>(
  {
    profilePicture: { type: String, default: DEFAULT_PROFILE_PICTURE_URL },
    username: { type: String, lowercase: true, minlength: 3, required: true, index: { unique: true } },
    password: { type: String, minlength: 8, required: true },
    email: { type: String, lowercase: true, required: false, unique: false },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    private: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    googleAuth: { type: Boolean, default: false },
    phoneCountryCode: { type: String, required: true },
    phoneNumber: { type: String, required: true, unique: true },
    previousUsernames: { type: [String], default: [] },
  },
  { timestamps: true },
);

/*
 * username validators
 * username must contain at least 3 characters and at least one letter
 */
userSchema.path('username').validate(async (username: string): Promise<boolean> => {
  const usernameRegex = /(?=.{3,})(?=.*[a-zA-Z])/;
  return usernameRegex.test(username);
}, 'Username must contains atleast 3 characters and atleast one letter.');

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
 * email validators
 * must be a valid email
 */
userSchema.path('email').validate(async (email: string): Promise<boolean> => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
}, 'Email must be valid.');

/*
 * first name validators
 * first name must contain all letters
 */
userSchema.path('firstName').validate(async (firstName: string): Promise<boolean> => {
  const firstNameRegex = /(?=.{1,})^[a-zA-Z]+$/;
  return firstNameRegex.test(firstName);
}, 'First name must contain all letters.');

/*
 * last name validators
 * last name must contain all letters
 */
userSchema.path('lastName').validate(async (lastName: string): Promise<boolean> => {
  const lastNameRegex = /(?=.{1,})^[a-zA-Z]+$/;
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

// hash password before saving
userSchema.pre<IUser>(/^findOneAndUpdate$/, function (next) {
  const user: IUser | any = this;

  if (user._update.$set.password !== null) {
    bcrypt.hash(user._update.$set.password, SALT_WORK_FACTOR, (err: CallbackError | undefined, hash: string) => {
      if (err) {
        // error hashing the token
        return next(err);
      }
      // overwrite the plain text token with the hashed token
      user._update.$set.password = hash;
      next();
    });
  } else {
    return next();
  }
});

// export so can be imported by other files
export const User: Model<IUser> = model<IUser>('users', userSchema);
