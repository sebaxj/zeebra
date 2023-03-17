// import packages
import { Router } from 'express';
import { doubleCsrf } from 'csrf-csrf';
import * as waitlistController from '../controllers/waitlist.controller';
import { HttpStatus, MAX_COOKIE_AGE } from '../utils/constants';
import { response } from '../types/responseDto.interface';

const {
  generateToken, // Use this in your routes to provide a CSRF hash cookie and token.
  doubleCsrfProtection, // This is the default CSRF protection middleware.
} = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET as string,
  cookieName: '_csrf',
  cookieOptions: {
    httpOnly: true,
    secure: true,
    maxAge: MAX_COOKIE_AGE,
  },
});

// routes
const router = Router();

//--------
// POST '/waitlist'
//--------
router.post('/', doubleCsrfProtection, waitlistController.createWaitlistUser);

//--------
// GET '/waitlist'
//--------
router.get('/', waitlistController.getWaitlistCount);

//--------
// GET '/csrf-token'
//--------
router.get('/csrf-token', (req, res) => {
  // get the csrf token
  const csrfToken = generateToken(res, req);

  return res.status(HttpStatus.OK).json(response(csrfToken, null, null));
});

// export to make importable by 'app.ts'
export default router;
