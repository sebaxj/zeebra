/**
 * Project-wide constants
 */

/**
 * Salt work factor for the bcrypt hashing algorithm
 * @type {number}
 */
export const SALT_WORK_FACTOR = 14;

/**
 * Maximum age for JSON Web Tokens in seconds
 * Age is 3 hours
 * @type {number}
 */
export const MAX_TOKEN_AGE = 3 * 60 * 60;

/**
 * Maximum age for a cookie in milliseconds
 * Age is 3 hours
 * @type {number}
 */
export const MAX_COOKIE_AGE = 3 * 60 * 60 * 1000;

/**
 * Sendgrid Email 'from' address
 * @type {string}
 */
export const SENDGRID_FROM_ADDRESS = 'sxj802@gmail.com';

/**
 * HTTP status codes
 */
export enum HttpStatus {
  OK = 200,
  CREATED = 201,
  NOT_FOUND = 404,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  INTERNAL_SERVER_ERROR = 500,
}

/**
 * Constant for 404 Unauthorized
 */
export const UNAUTHORIZED_ERROR = 'Error: Unauthorized. No token found.';
