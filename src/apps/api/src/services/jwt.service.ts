import * as jwt from 'jsonwebtoken';
import { MAX_TOKEN_AGE } from '../utils/constants';

export class JwtService {
  /**
   * Sign a JWT token from a User domain object
   * @param {UserTypes.UserResponseDomain} user - user to sign token for
   * @returns {string} - signed
   */
  signJWT(userDomain: UserTypes.UserResponseDomain): string {
    return jwt.sign(
      {
        id: userDomain._id,
        username: userDomain.username,
        email: userDomain.email,
        firstName: userDomain.firstName,
        lastName: userDomain.lastName,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: MAX_TOKEN_AGE,
      },
    );
  }
}
