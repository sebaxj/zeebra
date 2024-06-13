import { doubleCsrf } from 'csrf-csrf';
import { MAX_CSURF_AGE } from './constants.js';

export const {
  generateToken, // Use this in your routes to provide a CSRF hash cookie and token.
  doubleCsrfProtection, // This is the default CSRF protection middleware.
} = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET!,
  cookieName: '_csrf',
  cookieOptions: {
    sameSite: 'lax',
    secure: true,
    maxAge: MAX_CSURF_AGE,
  },
});
