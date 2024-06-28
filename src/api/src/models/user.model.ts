import { Schema, model, Model } from 'mongoose';
import { Field, ID, ObjectType } from 'type-graphql';
import { DEFAULT_PROFILE_PICTURE_URL } from '../utils/constants.js';
import { IUser } from '../types/user.types.js';

@ObjectType()
export class UserEntity implements Partial<IUser> {
  @Field((type) => ID)
  public readonly _id: string;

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
}

const userSchema: Schema<UserEntity> = new Schema<UserEntity>(
  {
    profilePicture: { type: String, default: DEFAULT_PROFILE_PICTURE_URL },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    private: { type: Boolean, default: false },
    phoneCountryCode: { type: String, required: true },
    phoneNumber: { type: String, required: false, unique: true },
  },
  { timestamps: true },
);

// compound index for phone number and phone country code
userSchema.index({ phoneNumber: 1, phoneCountryCode: 1 }, { unique: true });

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
