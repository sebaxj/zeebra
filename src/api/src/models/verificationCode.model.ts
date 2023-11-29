import { Schema, Model, model } from 'mongoose';
import { Field, GraphQLISODateTime, ID, ObjectType } from 'type-graphql';
import { IVerificationCode } from '../types/verificationCode.types';

@ObjectType()
export class VerificationCodeEntity implements Partial<IVerificationCode> {
  @Field((type) => ID)
  public readonly _id: string;

  @Field()
  public phoneNumber: string;

  @Field()
  public phoneCountryCode: string;

  @Field()
  public code: string;

  @Field()
  public verified: boolean;

  @Field((type) => GraphQLISODateTime)
  public createdAt: Date;
}

const verificationCodeSchema: Schema<VerificationCodeEntity> = new Schema<VerificationCodeEntity>(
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
verificationCodeSchema.path('phoneCountryCode').validate((phoneCountryCode: string): boolean => {
  const phoneCountryCodeRegex = /^\+[0-9]+$/;
  return phoneCountryCodeRegex.test(phoneCountryCode);
}, 'Phone country code must contain one + sign and all numbers.');

/*
 * phone number validators
 * phone number must contain all numbers
 */
verificationCodeSchema.path('phoneNumber').validate((phoneNumber: string): boolean => {
  const phoneNumberRegex = /^[0-9]+$/;
  return phoneNumberRegex.test(phoneNumber);
}, 'Phone number must contain all numbers.');

// export the model
const VerificationCodes: Model<VerificationCodeEntity> = model<VerificationCodeEntity>(
  'verification-codes',
  verificationCodeSchema,
);
export default VerificationCodes;
