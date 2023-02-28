/*
 * This file contains the functions for the 'waitlist' endpoint.
 * These are used in 'waitlist.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
import { Request, Response } from 'express';
import { UserMapper } from '../mappers/user.mapper';
import { EmailService } from '../services/email.service';
import { WaitlistService } from '../services/waitlist.service';
import { response } from '../types/responseDto.interface';
import { HttpStatus } from '../utils/constants';

const waitlistService = new WaitlistService();
const userMapper = new UserMapper();
const emailService = new EmailService();

//--------
// POST '/waitlist'
//--------
export const createWaitlistUser = async (req: Request, res: Response) => {
  try {
    const waitlistedUserResponseDomain: UserTypes.WaitlistUserResponseDomain =
      await waitlistService.createWaitlistUser(
        userMapper.createWaitlistUserDtoToDomain({
          email: req.body.email,
          firstName: req.body.firstName,
          lastName: req.body.lastName,
          howDidYouHear: req.body.howDidYouHear,
        }),
      );

    // if waitlist user email is prefixed by a +, do not send email
    if (!waitlistedUserResponseDomain.email.startsWith('+')) {
      // send email confirmation
      await emailService.sendEmailToWaitlistedUser(waitlistedUserResponseDomain);
    }

    // return OK response
    return res
      .status(HttpStatus.OK)
      .json(
        response(
          userMapper.waitlistUserResponseDomainToDto(waitlistedUserResponseDomain),
          null,
          null,
        ),
      );
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};

//--------
// GET '/waitlist'
//--------
export const getWaitlistCount = async (req: Request, res: Response) => {
  try {
    // get number of waitlisted users
    const waitlistCount: number = await waitlistService.getWaitlistCount();

    // return OK response
    return res.status(HttpStatus.OK).json(response(waitlistCount, null, null));
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
};
