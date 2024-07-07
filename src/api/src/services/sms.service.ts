import twilio from 'twilio';
import { Service } from 'typedi';
import { ErrorCode } from '../utils/constants.js';
import { Logger, createLog } from '../utils/logger.js';
import { VerificationCheckInstance } from 'twilio/lib/rest/verify/v2/service/verificationCheck.js';
import { CheckVerificationCodeDto } from 'types/verificationCode.types.js';

@Service()
export default class SmsService {
  private readonly smsClient: twilio.Twilio;

  constructor() {
    this.smsClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }

  /**
   * Send an SMS to a user
   * @param {string} phoneNumber - User phone number
   * @returns {Promise<void>} promise that resolves when SMS is sent
   */
  public async sendVerificationCode(phoneNumber: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (process.env.NODE_ENV === 'development') {
        resolve();
        return;
      }
      if (!process.env.TWILIO_SERVICE_SID) {
        Logger.error(
          createLog(ErrorCode.TWILIO_ERROR, 'No Service SID found', 'No Service SID found'),
        );
        reject(new Error('Service SID not set'));
        return;
      }

      this.smsClient.verify.v2
        .services(process.env.TWILIO_SERVICE_SID)
        .verifications.create({ to: phoneNumber, channel: 'sms' })
        .then(() => {
          return resolve();
        })
        .catch((err: unknown) => {
          Logger.error(
            createLog(
              ErrorCode.TWILIO_ERROR,
              `Service SID: ${process.env.TWILIO_SERVICE_SID}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  public async verifyCode(checkVerificationCodeDto: CheckVerificationCodeDto): Promise<void> {
    return new Promise((resolve, reject) => {
      if (process.env.NODE_ENV === 'development') {
        resolve();
        return;
      }
      if (!process.env.TWILIO_SERVICE_SID) {
        Logger.error(
          createLog(ErrorCode.TWILIO_ERROR, 'No Service SID found', 'No Service SID found'),
        );
        reject(new Error('Service SID not set'));
        return;
      }

      this.smsClient.verify.v2
        .services(process.env.TWILIO_SERVICE_SID)
        .verificationChecks.create({
          to: `${checkVerificationCodeDto.phoneCountryCode}${checkVerificationCodeDto.phoneNumber}`,
          code: checkVerificationCodeDto.code,
        })
        .then((verification: VerificationCheckInstance) => {
          if (verification.status === 'approved') {
            return resolve();
          }
          return reject(new Error('Verification failed: invalid code'));
        })
        .catch((err: unknown) => {
          Logger.error(
            createLog(
              ErrorCode.TWILIO_ERROR,
              `Service SID: ${process.env.TWILIO_SERVICE_SID}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }
}
