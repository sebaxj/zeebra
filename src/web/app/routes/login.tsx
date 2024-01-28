import { ActionFunctionArgs, LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { Form, useLoaderData } from '@remix-run/react';
import { gql, request as gRequest } from 'graphql-request';
import React, { useEffect } from 'react';
import Button from '~/components/Button';
import Loading from '~/components/Loading';
import loginStyles from '~/styles/login.module.css';
import indexStyles from '~/styles/index.module.css';
import { createUserSession, flashError, getFlashError, getToken } from '~/utils/session.server';

async function loader({ request }: LoaderFunctionArgs): ReturnType<typeof getFlashError> {
  const token: string | undefined = await getToken(request);
  if (token) return redirect('/map');

  return getFlashError(request);
}

function getErrorMessage(err: unknown): string | null {
  if (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    typeof err.response === 'object' &&
    err.response !== null &&
    'errors' in err.response &&
    Array.isArray(err.response.errors) &&
    err.response.errors[0] !== null
  ) {
    const errObj: unknown = err.response.errors.pop();

    if (
      typeof errObj === 'object' &&
      errObj !== null &&
      'message' in errObj &&
      typeof errObj.message === 'string'
    ) {
      return errObj.message;
    }
  }

  return null;
}

export default function LoginRoute(): JSX.Element {
  const { error: loaderError } = useLoaderData<typeof loader>();
  const [phoneNumber, setPhoneNumber] = React.useState<string>('');
  const [stage, setStage] = React.useState<'phone' | 'code'>('phone');
  const [error, setError] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // focus on the input when the page loads/refreshes
  useEffect(() => {
    inputRef.current?.focus();
  }, [loading, stage]);

  // track the laoder error with the component state error object
  useEffect(() => {
    if (loaderError) setError(loaderError);
  }, [loaderError]);

  return (
    <div className={indexStyles.container}>
      <h1 className={loginStyles.header}>Login</h1>

      {error && <div className={loginStyles.error}>{error}</div>}

      {loading && <Loading />}

      {stage === 'phone' && !loading && (
        <div className={loginStyles.content}>
          <input
            ref={inputRef}
            id="phoneNumber"
            required
            name="phoneNumber"
            type="tel"
            autoComplete="tel"
            placeholder="Phone Number"
            onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
              if (event.key === 'Enter') buttonRef.current?.click();
            }}
            onChange={(e) => {
              setPhoneNumber(e.target.value);
            }}
          />

          <Button
            ref={buttonRef}
            onClick={async () => {
              setLoading(true);

              const mutation: string = gql`
                mutation VerificationRequest($phoneCountryCode: String!, $phoneNumber: String!) {
                  requestVerificationCode(
                    data: { phoneCountryCode: $phoneCountryCode, phoneNumber: $phoneNumber }
                  ) {
                    id
                  }
                }
              `;

              await gRequest('http://localhost:8080/graphql', mutation, {
                phoneCountryCode: '+1',
                phoneNumber,
              })
                .then(() => {
                  if (error) setError('');
                  setStage('code');
                })
                .catch((err: unknown) => {
                  setError(getErrorMessage(err) ?? 'An unknown error occurred');
                })
                .finally(() => {
                  setLoading(false);
                });
            }}
          >
            SEND CODE
          </Button>
        </div>
      )}

      {stage === 'code' && !loading && (
        <Form method="post" className={loginStyles.content}>
          <input
            ref={inputRef}
            id="code"
            required
            name="code"
            type="text"
            autoComplete="code"
            placeholder="Code"
            onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
              if (event.key === 'Enter') buttonRef.current?.click();
            }}
          />
          <input type="hidden" name="phoneNumber" value={phoneNumber} />
          <Button ref={buttonRef} type="submit">
            VERIFY
          </Button>
        </Form>
      )}
    </div>
  );
}

interface LoginUser {
  loginUser: {
    id: string;
    token: string;
  };
}

async function action({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<{ message: string }>> {
  const formData = await request.formData();
  const phoneNumber: FormDataEntryValue | null = formData.get('phoneNumber');
  const code: FormDataEntryValue | null = formData.get('code');

  const mutation: string = gql`
    mutation Login($phoneCountryCode: String!, $phoneNumber: String!, $code: String!) {
      loginUser(
        data: { phoneCountryCode: $phoneCountryCode, phoneNumber: $phoneNumber, code: $code }
      ) {
        id
        token
      }
    }
  `;

  try {
    const response: LoginUser = await gRequest<LoginUser>(
      'http://localhost:8080/graphql',
      mutation,
      {
        phoneCountryCode: '+1',
        phoneNumber,
        code,
      },
    );
    return await createUserSession({
      request,
      token: response.loginUser.token,
    });
  } catch (err: unknown) {
    return await flashError(request, getErrorMessage(err) ?? 'An unknown error occurred', '/login');
  }
}

export { loader, action };
