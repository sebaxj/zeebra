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
   * @param {UserResponseDomain} userDomain - User domain object
   * @returns {Promise<void>} - promise that resolves when email is sent
   */
  async sendEmailToNewUser(userDomain: UserTypes.UserResponseDomain): Promise<void> {
    const msg: { to: string; from: string; subject: string; html: string } = {
      to: userDomain.email as string,
      from: SENDGRID_FROM_ADDRESS,
      subject: 'Welcome to the Social Network!',
      html: `Welcome to the Social Network, ${userDomain.firstName}! Confirm your account here:<br> ${
        process.env.BASE_URL + '/confirm-new?id=' + userDomain._id
      }`,
    };
    try {
      await sgMail.send(msg);
      return Promise.resolve();
    } catch (err: unknown) {
      Logger.error(createLog(ErrorCode.SENDGRID_ERROR, `Username: ${userDomain.username}`, err));
      return Promise.reject(err);
    }
  }
}
