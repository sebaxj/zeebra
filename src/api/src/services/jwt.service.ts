import jwt, { JwtPayload } from 'jsonwebtoken';
import { Service } from 'typedi';
import Jwt from '../types/jwt.types.js';
import { UserFullDto } from '../types/user.types.js';
import { MAX_TOKEN_AGE } from '../utils/constants.js';

const { sign, verify } = jwt;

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
    return sign(
      {
        id: user.id,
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
    const token: string | JwtPayload = verify(encodedToken, process.env.JWT_SECRET!);
    if (typeof token === 'string') {
      throw new Error('Error: JWT token is a string.');
    }
    return token as Jwt;
  }
}
