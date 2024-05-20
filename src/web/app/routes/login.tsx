import { ActionFunctionArgs, LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import { Form, useLoaderData } from '@remix-run/react';
import { gql, request as gRequest } from 'graphql-request';
import React, { useEffect, useRef, useState } from 'react';
import Button from '~/components/Button';
import Loading from '~/components/Loading';
import loginStyles from '~/styles/login.module.css';
import indexStyles from '~/styles/index.module.css';
import { createUserSession, flashError, getFlashError, getToken } from '~/utils/session.server';
import { getErrorMessage } from '~/utils/util';
import { useReqeustVerificationCode } from '~/utils/hooks';

async function loader({ request }: LoaderFunctionArgs): ReturnType<typeof getFlashError> {
  const token: string | undefined = await getToken(request);
  if (token) return redirect('/map');

  return getFlashError(request);
}

export default function LoginRoute(): JSX.Element {
  const { error: actionError } = useLoaderData<typeof loader>();
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [stage, setStage] = useState<'phone' | 'code'>('phone');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [requestVerificationCode, { error: verificationRequestError, isLoading }] =
    useReqeustVerificationCode();

  // focus on the input when the page loads/refreshes
  useEffect(() => {
    inputRef.current?.focus();
  }, [isLoading, stage]);

  return (
    <div className={indexStyles.container}>
      <h1 className={loginStyles.header}>Login</h1>

      {(actionError ?? verificationRequestError) && (
        <div className={loginStyles.error}>{actionError ?? verificationRequestError}</div>
      )}

      {isLoading && <Loading />}

      {stage === 'phone' && !isLoading && (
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
            onClick={() =>
              requestVerificationCode('+1', phoneNumber, { callback: () => setStage('code') })
            }
          >
            SEND CODE
          </Button>
        </div>
      )}

      {stage === 'code' && !isLoading && (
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

async function action({ request }: ActionFunctionArgs): Promise<TypedResponse<never>> {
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
