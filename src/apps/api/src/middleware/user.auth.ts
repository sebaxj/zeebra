/**
 * User Authentication middleware
 */
import * as bcrypt from 'bcrypt';
import { MAX_TOKEN_AGE, UNAUTHORIZED_ERROR, HttpStatus } from '../utils/constants';
import { Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import * as jwt from 'jsonwebtoken';
import { IUser } from '../models/user.model';
import 'dotenv/config';
import { response } from '../interfaces/responseDto.interface';

/**
 * Verify a plaintext password against a hashed password and return verification
 * @param input
 * @param hashed
 * @return bool
 */
export async function verifyPassword(input: string, hashed: string): Promise<boolean> {
  return await bcrypt.compare(input, hashed);
}

/**
 * Sign a JWT token
 * @param {IUser} user - user to sign token for
 * @returns {string} - signed token
 */
export function signJWT(user: IUser): string {
  return jwt.sign(
    {
      id: user._id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    },
    process.env.JWT_SECRET as string,
    {
      expiresIn: MAX_TOKEN_AGE, // 6 hours
    },
  );
}

/**
 * Decode a JWT token
 * @param {string} encodedToken - token to decode
 * @returns {object | string} - decoded decoded token
 * @throws {Error} - if token is invalid
 * @throws {Error} - if token is expired
 * @throws {Error} - if token is not signed with the correct secret
 * @throws {Error} - if token is not valid JSON
 */
export function decodeJWT(encodedToken: string): jwt.JwtPayload | string {
  return jwt.verify(encodedToken, process.env.JWT_SECRET as string);
}

/**
 * Authenticate a user using a JWT stored in a session cookie
 * @param req
 * @param res
 * @param next
 * @return void
 * @throws Error if the JWT is invalid
 */
export function userAuthenticator(
  req: TypedRequestBody<{ jwt: string }>,
  res: Response,
  next: () => void,
): void | Response {
  const token: string = req.cookies.jwt;
  if (token === undefined) {
    // no token found
    return res.status(HttpStatus.UNAUTHORIZED).json(response(null, UNAUTHORIZED_ERROR, null));
  }

  // else, try to decode the token
  try {
    const decodedToken = decodeJWT(token);
    req.body.jwt = decodedToken as string;
    next();
  } catch (err: unknown) {
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
}
