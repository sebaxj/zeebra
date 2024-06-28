import {
  Session,
  SessionStorage,
  TypedResponse,
  createCookieSessionStorage,
  json,
  redirect,
} from '@remix-run/node';

interface SessionData {
  token: string;
}

interface SessionFlashData {
  error: string;
}

const TOKEN_SESSION_KEY = 'token' as const;

/**
 * Session storage instance is created when this module is imported.
 */
const sessionStorage: SessionStorage<SessionData, SessionFlashData> = createCookieSessionStorage<
  SessionData,
  SessionFlashData
>({
  cookie: {
    name: '__session',

    httpOnly: true,
    path: '/',
    sameSite: 'lax',
    secrets: [process.env.SESSION_SECRET ?? 'secret'],
    secure: process.env.NODE_ENV === 'production',
  },
});

/**
 * Get the session from the request
 */
async function getSession(request: Request): Promise<Session<SessionData, SessionFlashData>> {
  const cookie = request.headers.get('Cookie');
  return sessionStorage.getSession(cookie);
}

/**
 * Create a user session using the users JWT token.
 */
async function createUserSession({
  request,
  token,
  url = '/',
}: {
  request: Request;
  token: string;
  url?: string;
}): Promise<TypedResponse<never>> {
  const session: Session<SessionData, SessionFlashData> = await getSession(request);
  session.set(TOKEN_SESSION_KEY, token);
  return redirect(url, {
    headers: {
      'Set-Cookie': await sessionStorage.commitSession(session, {
        maxAge: 60 * 60 * 24 * 30, // 30 days,
      }),
    },
  });
}

/**
 * Get the JWT token from the session
 */
async function getToken(request: Request): Promise<string | undefined> {
  const session: Session<SessionData, SessionFlashData> = await getSession(request);
  const token: string | undefined = session.get(TOKEN_SESSION_KEY);
  return token;
}

async function logout(request: Request): Promise<TypedResponse<never>> {
  const session = await getSession(request);
  return redirect('/login', {
    headers: {
      'Set-Cookie': await sessionStorage.destroySession(session),
    },
  });
}

/**
 * Flash an error message to the session which can be retrieved on the next request.
 */
async function flashError(
  request: Request,
  error: string,
  redirectUrl: string,
): Promise<TypedResponse<never>> {
  const session = await getSession(request);
  session.flash('error', error);
  return redirect(redirectUrl, {
    headers: {
      'Set-Cookie': await sessionStorage.commitSession(session),
    },
  });
}

/**
 * Get the flash error message from the session and clear it.
 */
async function getFlashError(request: Request): Promise<
  TypedResponse<{
    error: string | undefined;
  }>
> {
  const session = await getSession(request);
  const error = session.get('error');
  return json(
    { error },
    {
      headers: {
        'Set-Cookie': await sessionStorage.commitSession(session),
      },
    },
  );
}

export { getSession, logout, getToken, createUserSession, flashError, getFlashError };

export type { SessionData, SessionFlashData };
