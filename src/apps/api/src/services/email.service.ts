/**
 * Sendgrind Email Service API
 */
import { ErrorCode, SENDGRID_FROM_ADDRESS } from '../utils/constants';
import sgMail from '@sendgrid/mail';
import { createLog, Logger } from '../utils/logger';

export default class EmailService {
  constructor() {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);
  }

  /**
   * Send an email to a user
   * @param {WaitlistedUserResponseDomain} waitlistedUserDomain - new waitlisted user domain object
   * @returns {Promise<void>} - promise that resolves when email is sent
   */
  public async sendEmailToWaitlistedUser(
    waitlistedUserDomain: UserTypes.WaitlistUserResponseDomain,
  ): Promise<void> {
    const msg: { to: string; from: string; subject: string; html: string } = {
      to: waitlistedUserDomain.email,
      from: SENDGRID_FROM_ADDRESS,
      subject: 'Welcome to Zeebra!',
      html: `<i>Congratulations, ${waitlistedUserDomain.firstName}</i>! <br><p>We have added you to the waitlist for <b><i>Zeebra</i></b>. Stay tuned for updates!</p>`,
    };
    try {
      await sgMail.send(msg);
      return Promise.resolve();
    } catch (err: unknown) {
      Logger.error(
        createLog(ErrorCode.SENDGRID_ERROR, `Email: ${waitlistedUserDomain.email}`, err),
      );
      return Promise.reject(err);
    }
  }
}
