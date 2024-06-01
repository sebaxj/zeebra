import { Service } from 'typedi';
import VerificationRepository from '../repository/verification.repository';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
  VerificationResponseDto,
} from '../types/verificationCode.types';
import { VerificationCodeEntity } from '../models/verificationCode.model';
import { MongooseError } from 'mongoose';
import { Logger, createLog } from '../utils/logger';
import { ErrorCode } from '../utils/constants';
import VerificationMapper from '../mappers/verification.mapper';

@Service()
export default class VerificationService {
  constructor(private readonly verificationRepository: VerificationRepository) {}

  public async createVerificationCode(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<VerificationCodeEntity> {
    return new Promise((resolve, reject) => {
      this.verificationRepository
        .createVerificationCode(createVerificationCodeDto)
        .then((verificationCodeEntity: VerificationCodeEntity) => {
          return resolve(verificationCodeEntity);
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Couldn't create verification code for Phone Number: ${createVerificationCodeDto.phoneNumber} Phone Country Code: ${createVerificationCodeDto.phoneCountryCode}.`,
              err.message,
            ),
          );
          return reject(err);
        });
    });
  }

  public async verifyCode(
    createVerificationCodeDto: CheckVerificationCodeDto,
  ): Promise<VerificationResponseDto> {
    return new Promise((resolve, reject) => {
      this.verificationRepository
        .updateVerificationCode(createVerificationCodeDto, { verified: true })
        .then((verificationCodeEntity: VerificationCodeEntity) => {
          return resolve(VerificationMapper.verificationCodeEntityToDto(verificationCodeEntity));
        })
        .catch((err: MongooseError) => {
          Logger.error(
            createLog(
              ErrorCode.MONGOOSE_ERROR,
              `Couldn't verify phone number: +${createVerificationCodeDto.phoneCountryCode} ${createVerificationCodeDto.phoneNumber} with code ${createVerificationCodeDto.code}.`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }
}
