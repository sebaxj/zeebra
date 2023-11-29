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
 * Age is 60 days
 * @type {string}
 */
export const MAX_TOKEN_AGE = '60 days';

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
  SERVER_UNAVAILABLE = 503,
  REDIRECTED = 301,
}

/**
 * Constant Error codes
 */
export enum ErrorCode {
  VALIDATION_ERROR = 'User not signed in or JWT has expired.',
  JWT_DECODE_ERROR = 'JWT decode error.',
  MONGOOSE_ERROR = 'Mongoose error.',
  BCRYPT_ERROR = 'Bcrypt error.',
  USER_NOT_FOUND = 'User not found.',
  TOKEN_NOT_FOUND = 'Token not found.',
  POST_NOT_FOUND = 'Post not found.',
  COMMENT_NOT_FOUND = 'Comment not found.',
  SENDGRID_ERROR = 'Sendgrid error.',
  AWS_ERROR = 'AWS error.',
  UNAUTHORIZED_ERROR = 'Error: Unauthorized. No token found.',
  BLOCKED_ERROR = 'Error: Blocked. User is blocked or private.',
  SERVER_UNAVAILABLE = 'Error: Server unavailable.',
  UNABLE_TO_CREATE_USER = 'Error: Unable to create user.',
  UNABLE_TO_UPDATE_USER = 'Error: Unable to update user.',
  INTERNAL_ERROR = 'Error: Internal server error.',
  INVALID_PASSWORD = 'Warning: Invalid password.',
  INVALID_TOKEN = 'Warning: Invalid password reset token.',
  DUPLICATE_PASSWORD = 'Warning: Duplicate password.',
  BLOCKED_USER = 'Warning: Blocked user.',
  TWILIO_ERROR = 'Error: Twilio error.',
  USER_UNAVAILABLE = 'Error: User blocked or is private and not followed.',
  USER_PRIVATE = 'Error: User is private and not followed.',
  GOOGLE_AUTH_ERROR = "Error: Can't complete task because Google is used for authentication.",
  GOOGLE_AUTH_REDIRECT_ERROR = 'Error: Google OAuth 2.0 callback error.',
  EVENT_NOT_FOUND = 'Error: Event not found.',
}

/**
 * AWS S3 region
 * @type {string}
 */
export const AWS_REGION = 'us-east-1';

/**
 * AWS S3 bucket name
 * @type {string}
 */
export const AWS_S3_BUCKET = 'zeebra-production';

/**
 * Default profile picture URL
 * @type {string}
 */
export const DEFAULT_PROFILE_PICTURE_URL = 'default';

/**
 * MongoDB conntection timeout in milliseconds
 * @type {number}
 */
export const MONGO_CONN_TIMEOUT = 3000;
