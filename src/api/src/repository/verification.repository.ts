import { Service } from 'typedi';
import { CreateVerificationCodeDto } from '../types/verificationCode.types';
import VerificationCodes, { VerificationCodeEntity } from '../models/verificationCode.model';
import { FilterQuery, MongooseError } from 'mongoose';

@Service()
export default class VerificationRepository {
  public async createVerificationCode(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      // eslint-disable-next-line @typescript-eslint/no-magic-numbers
      const code: string = Math.floor(100000 + Math.random() * 900000).toString();
      VerificationCodes.findOneAndUpdate(
        createVerificationCodeDto,
        { ...createVerificationCodeDto, code },
        { upsert: true, runValidators: true, new: true },
      )
        .then((verificationCodeEntity: VerificationCodeEntity) => {
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async findVerificationCode(
    verificationCodeQuery: FilterQuery<VerificationCodeEntity>,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      VerificationCodes.findOne(verificationCodeQuery)
        .lean()
        .exec()
        .then((verificationCodeEntity: VerificationCodeEntity | null) => {
          if (verificationCodeEntity === null)
            return reject(
              new Error(
                `Verification code not found for ${verificationCodeQuery.phoneCountryCode} ${verificationCodeQuery.phoneNumber}`,
              ),
            );
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }

  public async updateVerificationCode(
    codeVerificationRequestDto: FilterQuery<VerificationCodeEntity>,
    updates: Partial<VerificationCodeEntity>,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      VerificationCodes.findOneAndUpdate(codeVerificationRequestDto, updates, {
        upsert: false,
        runValidators: true,
      })
        .lean()
        .exec()
        .then((verificationCodeEntity: VerificationCodeEntity | null) => {
          if (verificationCodeEntity === null)
            return reject(new Error('Verification code does not match this phone number'));
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          return reject(err);
        });
    });
  }
}
