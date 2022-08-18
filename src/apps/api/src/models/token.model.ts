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

import { Schema, model, Model } from 'mongoose';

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
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true },
    createAt: { type: Date, default: Date.now, expires: 3600 },
  },
  { timestamps: true },
);

export const Token: Model<IToken> = model<IToken>('reset-token', tokenSchema);
