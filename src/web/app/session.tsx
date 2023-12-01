import { createCookieSessionStorage } from '@remix-run/node';

interface SessionData {
  token: string;
}

interface SessionFlashData {
  error: string;
}

const { getSession, commitSession, destroySession } = createCookieSessionStorage<
  SessionData,
  SessionFlashData
>({
  // a Cookie from `createCookie` or the CookieOptions to create one
  cookie: {
    name: '__session',

    httpOnly: true,
    maxAge: 3600,
    path: '/',
    sameSite: 'lax',
    secure: true,
  },
});

export { getSession, commitSession, destroySession };
