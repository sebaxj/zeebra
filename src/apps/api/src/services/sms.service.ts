import twilio from 'twilio';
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
   * @returns {Promise<void>} promise that resolves when SMS is sent
   */
  public sendSmsToNewUser(phoneNumber: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const code: string = Math.floor(100000 + Math.random() * 900000).toString();
      this.smsClient.messages
        .create({
          body: `Welcome to Zeebra! Your verification code is ${code}`,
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

  /**
   * Send password reset SMS to user
   * @param {UserPasswordResetResponseDomain} userPasswordResetResponseDomain
   * @returns {Promise<void>} void promise which resolves when the SMS is sent
   */
  public sendPasswordResetSms(
    userPasswordResetResponseDomain: UserTypes.UserPasswordResetResponseDomain,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      this.smsClient.messages
        .create({
          body: `You have requested to reset your password. If you haven't, ignore this text. Click here to reset your password: ${process.env.BASE_URL}/user/password-reset/reset?id=${userPasswordResetResponseDomain._id}&token=${userPasswordResetResponseDomain.token}`,
          from: process.env.TWILIO_PHONE_NUMBER as string,
          to: userPasswordResetResponseDomain.phoneCountryCode + userPasswordResetResponseDomain.phoneNumber,
        })
        .then(() => {
          return resolve();
        })
        .catch((err: unknown) => {
          Logger.error(
            createLog(
              ErrorCode.TWILIO_ERROR,
              `Phone Number: ${
                userPasswordResetResponseDomain.phoneCountryCode + userPasswordResetResponseDomain.phoneNumber
              }`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }

  /**
   * Send a location invite to a user
   * @param {UserResponseDomain} userDomain
   * @param {string} locationName
   * @param {string} inviterName
   * @returns {Promise<boolean>} promise which resolves to true if the SMS is sent
   */
  public sendLocationInviteSms(
    userDomain: UserTypes.UserResponseDomain,
    locationName: string,
    inviterName: string,
  ): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.smsClient.messages
        .create({
          body: `${inviterName} has invited you to come to ${locationName} right now!`,
          from: process.env.TWILIO_PHONE_NUMBER as string,
          to: ((userDomain.phoneCountryCode as string) + userDomain.phoneNumber) as string,
        })
        .then(() => {
          return resolve(true);
        })
        .catch((err: unknown) => {
          Logger.error(
            createLog(
              ErrorCode.TWILIO_ERROR,
              `Phone Number: ${((userDomain.phoneCountryCode as string) + userDomain.phoneNumber) as string}`,
              err,
            ),
          );
          return reject(err);
        });
    });
  }
}
