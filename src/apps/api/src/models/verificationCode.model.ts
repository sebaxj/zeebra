/**
 * Model for the SMS Verification Codes for new users
 */
import { Schema, Model, model } from 'mongoose';

export interface IVerificationCode {
  _id: string;
  userId: Schema.Types.ObjectId;
  code: string;
  createdAt: Date;
  updatedAt?: Date;
  __v?: number;
}

const verificationCodeSchema: Schema<IVerificationCode> = new Schema<IVerificationCode>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    code: { type: String, required: true },
    createdAt: { type: Date, default: Date.now, expires: '5m' },
  },
  { timestamps: true },
);

// compound index
verificationCodeSchema.index({ userId: 1, code: 1 }, { unique: true });

// export the model
export const VerificationCode: Model<IVerificationCode> = model<IVerificationCode>(
  'verification-code',
  verificationCodeSchema,
);
