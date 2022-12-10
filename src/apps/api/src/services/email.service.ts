/**
 * Sendgrind Email Service API
 */
import { ErrorCode, SENDGRID_FROM_ADDRESS } from '../utils/constants';
import sgMail from '@sendgrid/mail';
import { createLog, Logger } from '../utils/logger';

export class EmailService {
  constructor() {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);
  }

  /**
   * Send an email to a user
   * @param {WaitlistedUserDomain} waitlistedUserDomain - new waitlisted user domain object
   * @returns {Promise<void>} - promise that resolves when email is sent
   */
  public async sendEmailToWaitlistedUser(waitlistedUserDomain): Promise<void> {
    const msg: { to: string; from: string; subject: string; html: string } = {
      to: waitlistedUserDomain.email,
      from: SENDGRID_FROM_ADDRESS,
      subject: 'Welcome to Zeebra!',
      html: `Congratulations, ${waitlistedUserDomain.firstName}! We have added you to the waitlist for Zeebra. Stay tuned for updates!.`,
    };
    try {
      await sgMail.send(msg);
      return Promise.resolve();
    } catch (err: unknown) {
      Logger.error(createLog(ErrorCode.SENDGRID_ERROR, `Email: ${waitlistedUserDomain.email}`, err));
      return Promise.reject(err);
    }
  }

  /**
* TODO: still need this since sms service is used instead?
   * Send an email to a user
   * @param {UserPasswordResetDomain} userPasswordResetDomain - user password reset domain object
   * @returns {Promise<void>} - promise that resolves when email is sent
  public async sendPasswordResetEmail(userPasswordResetDomain: UserTypes.UserPasswordResetResponseDomain): Promise<void> {
    const msg: { to: string; from: string; subject: string; html: string } = {
      to: userPasswordResetDomain.email,
      from: SENDGRID_FROM_ADDRESS,
      subject: 'Password Reset Request',
      html: `Hello ${
        userPasswordResetDomain.firstName
      },<br> We've received a request to reset the password for the account associated with the email ${
        userPasswordResetDomain.email
      }. Reset your password here:<br> ${
        process.env.BASE_URL +
        '/user/password-reset/reset?id=' +
        userPasswordResetDomain._id +
        '&token=' +
        userPasswordResetDomain.token
      }`,
    };
    try {
      await sgMail.send(msg);
      return Promise.resolve();
    } catch (err: unknown) {
      Logger.error(createLog(ErrorCode.SENDGRID_ERROR, `User ID: ${userPasswordResetDomain._id}`, err));
      return Promise.reject(err);
    }
  }
   */
}
