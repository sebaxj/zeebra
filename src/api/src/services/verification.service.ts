import { Service } from 'typedi';
import {
  CheckVerificationCodeDto,
  CreateVerificationCodeDto,
} from '../types/verificationCode.types.js';
import { Logger, createLog } from '../utils/logger.js';
import { ErrorCode } from '../utils/constants.js';
import SmsService from './sms.service.js';

@Service()
export default class VerificationService {
  constructor(private readonly smsService: SmsService) {}

  public async sendVerificationCode(
    createVerificationCodeDto: CreateVerificationCodeDto,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      this.smsService
        .sendVerificationCode(
          `${createVerificationCodeDto.phoneCountryCode}${createVerificationCodeDto.phoneNumber}`,
        )
        .then(() => {
          return resolve();
        })
        .catch((err: unknown) => {
          console.log(err);
          Logger.error(
            createLog(
              ErrorCode.TWILIO_ERROR,
              `Couldn't create verification code for Phone Number: ${createVerificationCodeDto.phoneNumber} Phone Country Code: ${createVerificationCodeDto.phoneCountryCode}.`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public async verifyCode(checkVerificationCodeDto: CheckVerificationCodeDto): Promise<void> {
    return new Promise((resolve, reject) => {
      this.smsService
        .verifyCode(checkVerificationCodeDto)
        .then(() => {
          return resolve();
        })
        .catch((err: Error) => {
          Logger.error(
            createLog(
              ErrorCode.TWILIO_ERROR,
              `Couldn't verify phone number: +${checkVerificationCodeDto.phoneCountryCode} ${checkVerificationCodeDto.phoneNumber} with code ${checkVerificationCodeDto.code}.`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }
}
