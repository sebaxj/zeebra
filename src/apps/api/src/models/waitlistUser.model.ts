/*
 * Mongoose Post Model
 */

// import packages
import { Schema, model, Model } from 'mongoose';

// Waitlist User interface
export interface IWaitlistUser {
  _id: Schema.Types.ObjectId;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  howDidYouHear: string;
  createdAt?: Date;
  updatedAt?: Date;
  __v?: number;
}

export const waitlistUserSchema: Schema<IWaitlistUser> = new Schema<IWaitlistUser>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, unique: true, required: false },
    phone: { type: String, unique: true, required: false },
    howDidYouHear: {
      type: String,
      required: true,
      enum: ['word-of-mouth', 'facebook', 'reddit', 'twitter', 'instagram', 'other'],
    },
  },
  { timestamps: true },
);

/*
 * first name validators
 * first name must contain all letters
 */
waitlistUserSchema.path('firstName').validate(async (firstName: string): Promise<boolean> => {
  const firstNameRegex = /(?=.{1,})^[a-zA-Z]+$/;
  return firstNameRegex.test(firstName);
}, 'First name must contain all letters.');

/*
 * last name validators
 * last name must contain all letters
 */
waitlistUserSchema.path('lastName').validate(async (lastName: string): Promise<boolean> => {
  const lastNameRegex = /(?=.{1,})^[a-zA-Z]+$/;
  return lastNameRegex.test(lastName);
}, 'Last name must contain all letters.');

/*
 * email validators
 * must be a valid email
 */
waitlistUserSchema.path('email').validate(async (email: string): Promise<boolean> => {
  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
  return emailRegex.test(email);
}, 'Email must be valid.');

/**
 * phone validators
 * must be a valid phone number. Must contain a + followed by 11 digits
 */
waitlistUserSchema.path('phone').validate(async (phone: string): Promise<boolean> => {
  const phoneRegex = /^\+[0-9]{11}$/;
  return phoneRegex.test(phone);
}, 'Phone must be valid.');

// export so can be imported by other files
export const WaitlistUser: Model<IWaitlistUser> = model<IWaitlistUser>('waitlist-user', waitlistUserSchema);
