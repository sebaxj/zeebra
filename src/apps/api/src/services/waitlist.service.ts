import { MongooseError } from 'mongoose';
import WaitlistRepository from '../repository/waitlist.repository';

export default class WaitlistService {
  waitlistRepository: WaitlistRepository;

  constructor() {
    this.waitlistRepository = new WaitlistRepository();
  }

  /**
   * Public function to create a new waitlist service
   * @param {CreateWaitlistUserDomain} createWaitlistUserDomain - new waitlisted user domain object
   * @returns {Promise<WaitlistUserReponseDomain>} promise which resolves to the waitlisted user domain object
   */
  public createWaitlistUser(
    createWaitlistUserDomain: UserTypes.CreateWaitlistUserDomain,
  ): Promise<UserTypes.WaitlistUserResponseDomain> {
    return new Promise((resolve, reject) => {
      this.waitlistRepository
        .createWaitlistUser(createWaitlistUserDomain)
        .then((waitlistUserDomain: UserTypes.WaitlistUserResponseDomain) => {
          return resolve(waitlistUserDomain);
        })
        .catch((err: MongooseError) => {
          return reject(err.name);
        });
    });
  }

  /**
   * Public function to return the number of waitlisted users
   * @returns {Promise<number>} promise which resolves to the number of waitlisted users
   */
  public getWaitlistCount(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.waitlistRepository
        .getWaitlistCount()
        .then((count: number) => {
          return resolve(count);
        })
        .catch((err: MongooseError) => {
          return reject(err.name);
        });
    });
  }
}
