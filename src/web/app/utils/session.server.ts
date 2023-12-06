import {
  Session,
  SessionStorage,
  TypedResponse,
  createCookieSessionStorage,
  redirect,
} from '@remix-run/node';

interface SessionData {
  token: string;
}

interface SessionFlashData {
  error: string;
}

const TOKEN_SESSION_KEY = 'token' as const;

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

async function getSession(request: Request): Promise<Session<SessionData, SessionFlashData>> {
  const cookie = request.headers.get('Cookie');
  return sessionStorage.getSession(cookie);
}

async function createUserSession({
  request,
  token,
}: {
  request: Request;
  token: string;
}): Promise<TypedResponse<never>> {
  const session: Session<SessionData, SessionFlashData> = await getSession(request);
  session.set(TOKEN_SESSION_KEY, token);
  return redirect('/', {
    headers: {
      'Set-Cookie': await sessionStorage.commitSession(session, {
        maxAge: 60 * 60 * 24, // 1 day,
      }),
    },
  });
}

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

export { getSession, logout, getToken, createUserSession };

export type { SessionData, SessionFlashData };
