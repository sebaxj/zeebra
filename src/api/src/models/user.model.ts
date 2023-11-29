import { Schema, model, Model, CallbackError } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { SALT_WORK_FACTOR, DEFAULT_PROFILE_PICTURE_URL } from '../utils/constants';
import { Field, ID, ObjectType } from 'type-graphql';
import { IUser } from '../types/user.types';

@ObjectType()
export class UserEntity implements Partial<IUser> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field()
  public username: string;

  @Field()
  public password: string;

  @Field()
  public profilePicture: string;

  @Field()
  public firstName: string;

  @Field()
  public lastName: string;

  @Field()
  public private: boolean;

  @Field()
  public phoneCountryCode: string;

  @Field()
  public phoneNumber: string;

  @Field()
  public onesignalId: string;
}

const userSchema: Schema<UserEntity> = new Schema<UserEntity>(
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
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    private: { type: Boolean, default: false },
    phoneCountryCode: { type: String, required: true },
    phoneNumber: { type: String, required: false, unique: true },
    onesignalId: { type: String, default: '' },
  },
  { timestamps: true },
);

/*
 * username validators
 * username must contain at least 3 characters and less than 20 characters
 * where valid characters are letters, ., and _
 */
userSchema.path('username').validate(async (username: string): Promise<boolean> => {
  const usernameRegex = /^[a-zA-Z._]{3,20}$/;
  return usernameRegex.test(username);
}, 'Username must contains atleast 3 characters which are letters, ., and _.');

/*
 * first name validators
 * first name must contain all letters or spaces or . or -
 */
userSchema.path('firstName').validate(async (firstName: string): Promise<boolean> => {
  const firstNameRegex = /^[a-zA-Z]{3,}$/;
  return firstNameRegex.test(firstName);
}, 'First name must contain all letters and atleast 3 characters.');

/*
 * last name validators
 * last name must contain all letters
 */
userSchema.path('lastName').validate(async (lastName: string): Promise<boolean> => {
  const lastNameRegex = /^[a-zA-Z]+$/;
  return lastNameRegex.test(lastName);
}, 'Last name must contain all letters and atleast 1 character.');

/*
 * password validators
 * password must contains at least 8 characters, at least 1 lowercase letter,
 * 1 uppercase letter, 1 special character, and 1 number
 */
userSchema.path('password').validate(async (password: string): Promise<boolean> => {
  // eslint-disable-next-line no-useless-escape
  const passwordRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*\s])(?=.{8,})/;
  return passwordRegex.test(password);
}, 'Password must contain at least 8 characters, 1 lowercase letter, 1 uppercase letter, 1 special character, 1 number.');

/*
 * pre-save mongoose hook to salt and hash the user password
 */
userSchema.pre<UserEntity>('save', function preSave(next) {
  /* eslint-disable */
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
    next();
  }
  /* eslint-enable */
});

// hash password before saving
userSchema.pre<UserEntity>(/^findOneAndUpdate$/, function preUpdate(next) {
  /* eslint-disable */
  const user: any = this;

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
    next();
  }
  /* eslint-enable */
});

const Users: Model<UserEntity> = model<UserEntity>('users', userSchema);
export default Users;
