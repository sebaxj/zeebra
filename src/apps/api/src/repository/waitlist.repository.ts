import { HydratedDocument, MongooseError } from 'mongoose';
import { UserMapper } from '../mappers/user.mapper';
import { IWaitlistUser, WaitlistUser } from '../models/waitlistUser.model';
import { ErrorCode } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';

export class WaitlistRepository {
  userMapper: UserMapper;

  constructor() {
    this.userMapper = new UserMapper();
  }

  /**
   * Public funciton to create a new waitlisted user in the database
   * @param {CreateWaitlistUserDomain} createWaitlistUserDomain - new waitlisted user domain object
   * @returns {Promise<WaitlistResponseDomain>} promise which resolves to the waitlisted user domain object
   */
  public createWaitlistUser(
    createWaitlistUserDomain: UserTypes.CreateWaitlistUserDomain,
  ): Promise<UserTypes.WaitlistUserResponseDomain> {
    return new Promise((resolve, reject) => {
      const waitlistUserDocument: HydratedDocument<IWaitlistUser> = new WaitlistUser(createWaitlistUserDomain);
      waitlistUserDocument
        .save()
        .then((waitlistUser: IWaitlistUser) => {
          return resolve(this.userMapper.IWaitlistUserToDomain(waitlistUser));
        })
        .catch((err: MongooseError) => {
          // error saving the user
          Logger.error(
            createLog(ErrorCode.UNABLE_TO_CREATE_USER, `Email: ${createWaitlistUserDomain.email}.`, err.message),
          );
          return reject(err);
        });
    });
  }
}
