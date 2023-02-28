/*
 * Mongoose User Model
 */

// import packages
import { Schema, model, Model, CallbackError } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { SALT_WORK_FACTOR, DEFAULT_PROFILE_PICTURE_URL } from '../utils/constants';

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
  onesignalId?: string;
  createdAt?: Date;
  expiresAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

const userSchema: Schema<IUser> = new Schema<IUser>(
  {
    profilePicture: { type: String, default: DEFAULT_PROFILE_PICTURE_URL },
    username: {
      type: String,
      lowercase: true,
      minlength: 3,
      required: true,
      index: { unique: true },
    },
    password: { type: String, minlength: 8, required: true },
    email: { type: String, lowercase: true, required: false, unique: false },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    private: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    googleAuth: { type: Boolean, default: false },
    phoneCountryCode: { type: String, required: false },
    phoneNumber: { type: String, required: false, unique: true },
    onesignalId: { type: String, default: '' },
  },
  { timestamps: true },
);

/*
 * email validators
 * must be a valid email
 */
userSchema.path('email').validate(async (email: string): Promise<boolean> => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
}, 'Email must be valid.');

/*
 * password validators
 * password must contains at least 8 characters, at least 1 lowercase letter,
 * 1 uppercase letter, 1 special character, and 1 number
 */
userSchema.path('password').validate(async (password: string): Promise<boolean> => {
  const passwordRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])(?=.{8,})/;
  return passwordRegex.test(password);
}, 'Password must contain at least 8 characters, 1 lowercase letter, 1 uppercase letter, 1 special character, 1 number.');

// hash password before saving
userSchema.pre<IUser>(/^findOneAndUpdate$/, function (next) {
  const user: IUser | any = this;

  if (user._update.$set.password != null) {
    bcrypt.hash(
      user._update.$set.password,
      SALT_WORK_FACTOR,
      (err: CallbackError | undefined, hash: string) => {
        if (err) {
          // error hashing the token
          return next(err);
        }
        // overwrite the plain text token with the hashed token
        user._update.$set.password = hash;
        next();
      },
    );
  } else {
    return next();
  }
});

// export so can be imported by other files
export const User: Model<IUser> = model<IUser>('users', userSchema);
