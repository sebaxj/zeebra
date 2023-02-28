/**
 * Model for the Password Reset database.
 * When a user requests a password reset, a token is generated and stored in the database.
 * The token is then sent to the user's email address.
 * The user then clicks the link in the email to reset their password.
 * The token is then checked against the database to ensure it is valid.
 * If the token is valid, the user is then prompted to enter a new password.
 * The new password is then hashed and stored in the database.
 * The token is then deleted from the database.
 * The user is then redirected to the login page.
 */

import { Schema, model, Model, CallbackError } from 'mongoose';
import { User, IUser } from './user.model';
import * as bcrypt from 'bcrypt';
const SALT_WORK_FACTOR = 10;

// password reset interface
export interface IToken {
  _id?: Schema.Types.ObjectId;
  userId: Schema.Types.ObjectId;
  token: string;
  createdAt: Date;
  updatedAt?: Date;
  __v?: number;
}

const tokenSchema: Schema<IToken> = new Schema<IToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'users', required: true, index: { unique: true } },
    token: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: 3600 },
  },
  { timestamps: true },
);

// token compound indexes
tokenSchema.index({ userId: 1, token: 1 }, { unique: false });

// userId validator
// userId must be an existing user
tokenSchema.path('userId').validate(async (userId: Schema.Types.ObjectId) => {
  const user: IUser | null = await User.findById(userId);
  return user !== null;
});

// hash token before saving
tokenSchema.pre<IToken>(/^findOneAndUpdate$/, function (next) {
  const token: IToken | any = this;

  if (token._update.$set.token !== null) {
    bcrypt.hash(
      token._update.$set.token,
      SALT_WORK_FACTOR,
      (err: CallbackError | undefined, hash: string) => {
        if (err) {
          // error hashing the token
          return next(err);
        }
        // overwrite the plain text token with the hashed token
        token._update.$set.token = hash;
        next();
      },
    );
  } else {
    return next();
  }
});

// export the model
export const Token: Model<IToken> = model<IToken>('reset-token', tokenSchema);
