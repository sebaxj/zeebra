/**
 * User Authentication middleware
 */
import { ErrorCode, HttpStatus } from '../utils/constants';
import { NextFunction, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import 'dotenv/config';
import { response } from '../types/responseDto.interface';
import { createLog, Logger } from '../utils/logger';

// log constants
const JWT_ERROR = 'Error decoding JWT.';
const VALIDATION_ERROR = 'User not signed in or JWT has expired.';

/**
 * Decode a JWT token
 * @param {string} encodedToken - token to decode
 * @returns {object | string} - decoded decoded token
 * @throws {Error} - if token is invalid
 * @throws {Error} - if token is expired
 * @throws {Error} - if token is not signed with the correct secret
 * @throws {Error} - if token is not valid JSON
 */
function decodeJWT(encodedToken: string): jwt.JwtPayload | string {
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
  req: Request | any,
  res: Response,
  next: NextFunction,
): void | Response {
  const token: string = req.cookies.jwt;
  if (token == undefined) {
    // no token found
    Logger.info(createLog(VALIDATION_ERROR, 'No token found in session cookie.', null));
    return res
      .status(HttpStatus.UNAUTHORIZED)
      .json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  }

  // else, try to decode the token
  try {
    const decodedToken = decodeJWT(token);
    req.body.jwt = decodedToken as string;
    (req as Request & { jwt: string }).jwt = decodedToken as string;
    next();
  } catch (err: unknown) {
    // error decoding token
    Logger.error(createLog(JWT_ERROR, req.cookies.jwt, err));
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
}

/**
 * Validate that a user is themselves when acting on their own account
 * @param req
 * @param res
 * @param next
 * @return void
 * @throws Error if the user is not themselves
 */
export function userSelfAuthenticator(
  req: Request,
  res: Response,
  next: NextFunction,
): void | Response {
  const token: string = req.cookies.jwt;
  if (token == undefined) {
    // no token found
    Logger.info(createLog(VALIDATION_ERROR, 'No token found in session cookie.', null));
    return res
      .status(HttpStatus.UNAUTHORIZED)
      .json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
  }

  // else, try to decode the token
  try {
    const decodedToken = decodeJWT(token);
    if ((decodedToken as jwt.JwtPayload).username !== req.params.username) {
      // user is not themselves
      Logger.error(
        createLog(
          VALIDATION_ERROR,
          `Token Username: ${(decodedToken as jwt.JwtPayload).username}. Request Username: ${
            req.params.username
          }.`,
          null,
        ),
      );
      return res
        .status(HttpStatus.UNAUTHORIZED)
        .json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
    }
    req.body.jwt = decodedToken as string;
    next();
  } catch (err: unknown) {
    // error decoding token
    Logger.error(createLog(JWT_ERROR, req.cookies.jwt, err));
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, err, null));
  }
}

// Basic authentication middleware
export function basicAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const encodedCredentials: string = authHeader.split(' ')[1] as string;
    const credentials = Buffer.from(encodedCredentials, 'base64').toString('utf-8');
    const [providedUsername, providedPassword] = credentials.split(':');

    if (
      providedUsername === process.env.BASIC_AUTH_USERNAME &&
      providedPassword === process.env.BASIC_AUTH_PASSWORD
    ) {
      return next();
    }
  }

  res.set('WWW-Authenticate', 'Basic realm="Restricted Area"');
  return res.status(401).send('Authentication required.');
}
