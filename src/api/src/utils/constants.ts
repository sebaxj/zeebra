/**
 * Project-wide constants
 */

/**
 * Maximum age for JSON Web Tokens in seconds
 * Age is 60 days
 */
const MAX_TOKEN_AGE = '60 days' as const;

/**
 * Maximum age for CSRF tokens in seconds
 * Age is 1 hour
 */
const MAX_CSURF_AGE = 3600 as const;

/**
 * HTTP status codes
 */
enum HttpStatus {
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
enum ErrorCode {
  VALIDATION_ERROR = 'User not signed in or JWT has expired.',
  JWT_DECODE_ERROR = 'JWT decode error.',
  MONGOOSE_ERROR = 'Mongoose error.',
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
 */
const AWS_REGION = 'us-east-1' as const;

/**
 * AWS S3 bucket name
 * @type {string}
 */
const AWS_S3_BUCKET = 'zeebra-production' as const;

/**
 * Default profile picture URL
 * @type {string}
 */
const DEFAULT_PROFILE_PICTURE_URL = 'default' as const;

/**
 * MongoDB conntection timeout in milliseconds
 * @type {number}
 */
const MONGO_CONN_TIMEOUT = 3000 as const;

export {
  MAX_TOKEN_AGE,
  HttpStatus,
  ErrorCode,
  AWS_REGION,
  AWS_S3_BUCKET,
  DEFAULT_PROFILE_PICTURE_URL,
  MONGO_CONN_TIMEOUT,
  MAX_CSURF_AGE,
};
