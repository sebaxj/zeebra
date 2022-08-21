/**
 * Sendgrind Email Service API
 */
import { SENDGRID_FROM_ADDRESS } from '../utils/constants';
import sgMail from '@sendgrid/mail';
sgMail.setApiKey(process.env.SENDGRID_API_KEY as string);

/**
 * Send an email to a user
 * interface signupEmailMessage {
 *   to: string;
 *   from: string;
 *   subject: string;
 *   text?: string;
 *   html?: string;
 * }
 * @param {string} email - email to send to
 * @param {string} firstName - first name of user
 * @param {string} lastName - last name of user
 * @returns {Promise<void>} - promise that resolves when email is sent
 */
export async function sendEmail(email: string, subject: string, message: string): Promise<void> {
  const msg: { to: string; from: string; subject: string; html: string } = {
    to: email,
    from: SENDGRID_FROM_ADDRESS,
    subject: subject,
    html: message,
  };
  try {
    await sgMail.send(msg);
    return Promise.resolve();
  } catch (err: unknown) {
    return Promise.reject(err);
  }
}
