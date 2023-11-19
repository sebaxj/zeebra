import * as jwt from 'jsonwebtoken';
import { Service } from 'typedi';
import Jwt from '../models/jwt.model';
import { UserResponseFullDto } from '../types/user.types';
import { MAX_TOKEN_AGE } from '../utils/constants';

@Service()
export default class JwtService {
  /**
   * Sign a JWT token from a User domain object
   * @param {UserResponseFullDto} user - user to sign token for
   * @returns {string} - signed
   */
  public signJWT(user: UserResponseFullDto): string {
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
    return jwt.verify(encodedToken, process.env.JWT_SECRET!) as unknown as Jwt;
  }
}
