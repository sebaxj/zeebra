import twilio from 'twilio';
import { Service } from 'typedi';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

@Service()
export default class SmsService {
  private readonly smsClient: twilio.Twilio;

  constructor() {
    this.smsClient = twilio(
      process.env.TWILIO_ACCOUNT_SID as string,
      process.env.TWILIO_AUTH_TOKEN as string,
    );
  }

  /**
   * Send an SMS to a user
   * @param {string} phoneNumber - User phone number
   * @param {string} code - verification code
   * @returns {Promise<void>} promise that resolves when SMS is sent
   */
  public sendVerificationCode(phoneNumber: string, code: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.smsClient.messages
        .create({
          body: `From Zeebra: Your verification code is ${code}`,
          from: process.env.TWILIO_PHONE_NUMBER as string,
          to: phoneNumber,
        })
        .then(() => {
          return resolve();
        })
        .catch((err: unknown) => {
          Logger.error(createLog(ErrorCode.TWILIO_ERROR, `Phone Number: ${phoneNumber}`, err));
          return reject(err);
        });
    });
  }
}
