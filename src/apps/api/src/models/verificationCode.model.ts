/**
 * Model for the SMS Verification Codes for new users
 */
import { Schema, Model, model } from 'mongoose';

export interface IVerificationCode {
  _id: string;
  phoneNumber: string;
  phoneCountryCode: string;
  code: string;
  verified: boolean;
  createdAt: Date;
  updatedAt?: Date;
  __v?: number;
}

const verificationCodeSchema: Schema<IVerificationCode> = new Schema<IVerificationCode>(
  {
    phoneNumber: { type: String, required: true },
    phoneCountryCode: { type: String, required: true },
    code: { type: String, required: true },
    verified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now, expires: '10m' },
  },
  { timestamps: true },
);

// compound index
verificationCodeSchema.index(
  { phoneNumber: 1, phoneCountryCode: 1, verified: 1, code: 1 },
  { unique: true },
);
verificationCodeSchema.index(
  { phoneNumber: 1, phoneCountryCode: 1, verified: 1 },
  { unique: true },
);
verificationCodeSchema.index({ phoneNumber: 1, phoneCountryCode: 1 }, { unique: true });

/*
 * phone country code validators
 * phone country code must contain a + sign and then all numbers
 */
verificationCodeSchema
  .path('phoneCountryCode')
  .validate(async (phoneCountryCode: string): Promise<boolean> => {
    const phoneCountryCodeRegex = /^\+[0-9]+$/;
    return phoneCountryCodeRegex.test(phoneCountryCode);
  }, 'Phone country code must contain one + sign and all numbers.');

/*
 * phone number validators
 * phone number must contain all numbers
 */
verificationCodeSchema
  .path('phoneNumber')
  .validate(async (phoneNumber: string): Promise<boolean> => {
    const phoneNumberRegex = /^[0-9]+$/;
    return phoneNumberRegex.test(phoneNumber);
  }, 'Phone number must contain all numbers.');

// export the model
export const VerificationCodes: Model<IVerificationCode> = model<IVerificationCode>(
  'verification-codes',
  verificationCodeSchema,
);
