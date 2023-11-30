import { Schema, model, Model } from 'mongoose';
import { DEFAULT_PROFILE_PICTURE_URL } from '../utils/constants';
import { Field, ID, ObjectType } from 'type-graphql';
import { IUser } from '../types/user.types';

@ObjectType()
export class UserEntity implements Partial<IUser> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field()
  public username: string;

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

const Users: Model<UserEntity> = model<UserEntity>('users', userSchema);
export default Users;
