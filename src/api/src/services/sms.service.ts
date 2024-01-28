import { Service } from 'typedi';

@Service()
export default class SmsService {
  // private readonly smsClient: twilio.Twilio;

  // constructor() {
  //   this.smsClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  // }

  /**
   * Send an SMS to a user
   * @param {string} phoneNumber - User phone number
   * @param {string} code - verification code
   * @returns {Promise<void>} promise that resolves when SMS is sent
   */
  public async sendVerificationCode(phoneNumber: string, code: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // TODO: enable Twilio account
      // this.smsClient.messages
      //   .create({
      //     body: `From Zeebra: Your verification code is ${code}`,
      //     from: process.env.TWILIO_PHONE_NUMBER!,
      //     to: phoneNumber,
      //   })
      //   .then(() => {
      //     return resolve();
      //   })
      //   .catch((err: unknown) => {
      //     Logger.error(createLog(ErrorCode.TWILIO_ERROR, `Phone Number: ${phoneNumber}`, err));
      //     return reject(err);
      //   });
      resolve();
    });
  }
}
