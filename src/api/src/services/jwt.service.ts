import * as jwt from 'jsonwebtoken';
import { Service } from 'typedi';
import Jwt from '../types/jwt.types';
import { UserFullDto } from '../types/user.types';
import { MAX_TOKEN_AGE } from '../utils/constants';

@Service()
export default class JwtService {
  /**
   * Sign a JWT token from a User domain object
   * @param {UserFullDto} user - user to sign token for
   * @returns {string} - signed
   */
  public signJWT(user: UserFullDto): string {
    if (!process.env.JWT_SECRET) {
      throw new Error('Error: JWT secret environment variable not set.');
    }
    return jwt.sign(
      {
        id: user.id,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: MAX_TOKEN_AGE,
      },
    );
  }

  public decodeJWT(encodedToken: string): Jwt {
    const token: string | jwt.JwtPayload = jwt.verify(encodedToken, process.env.JWT_SECRET!);
    if (typeof token === 'string') {
      throw new Error('Error: JWT token is a string.');
    }
    return token as Jwt;
  }
}
