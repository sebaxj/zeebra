import twilio from 'twilio';
import crypto from 'crypto';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export class SmsService {
  smsClient: twilio.Twilio;

  constructor() {
    this.smsClient = twilio(process.env.TWILIO_ACCOUNT_SID as string, process.env.TWILIO_AUTH_TOKEN as string);
  }

  /**
   * Send an SMS to a user
   * @param {string} phoneNumber - User phone number
   * @returns {Promise<void>} - promise that resolves when SMS is sent
   */
  sendSmsToNewUser(phoneNumber: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const code: string = crypto.randomBytes(6).toString('hex');
      this.smsClient.messages
        .create({
          body: `Welcome to Zeebra! Your verification code is ${code}`,
          from: process.env.TWILIO_PHONE_NUMBER as string,
          to: phoneNumber,
        })
        .then(() => {
          resolve();
        })
        .catch((err: unknown) => {
          Logger.error(createLog(ErrorCode.TWILIO_ERROR, `Phone Number: ${phoneNumber}`, err));
          reject(err);
        });
    });
  }
}
