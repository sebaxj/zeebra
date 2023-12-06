import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  TypedResponse,
  json,
  redirect,
} from '@remix-run/node';
import { Form } from '@remix-run/react';
import { gql, request as gRequest } from 'graphql-request';
import React from 'react';
import Button from '~/components/Button';
import styles from '~/styles/login.module.css';
import { createUserSession, getToken } from '~/utils/session.server';

async function loader({ request }: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (token) return redirect('/');

  return null;
}

export default function LoginRoute(): JSX.Element {
  const [phoneNumber, setPhoneNumber] = React.useState<string>('');
  const [stage, setStage] = React.useState<'phone' | 'code'>('phone');

  return (
    <div className={styles.container}>
      <h1 className={styles.header}>Login</h1>

      {stage === 'phone' ? (
        <div className={styles.content}>
          <input
            id="phoneNumber"
            required
            name="phoneNumber"
            type="tel"
            autoComplete="tel"
            placeholder="Phone Number"
            onChange={(e) => {
              setPhoneNumber(e.target.value);
            }}
          />

          <Button
            onClick={async () => {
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
              }).then(() => {
                setStage('code');
              });
            }}
          >
            VERIFY
          </Button>
        </div>
      ) : (
        <Form method="post" className={styles.content}>
          <input
            id="code"
            required
            name="code"
            type="text"
            autoComplete="code"
            placeholder="Code"
          />
          <input type="hidden" name="phoneNumber" value={phoneNumber} />
          <Button type="submit">VERIFY</Button>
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

  if (!code) return json({ message: 'Code is empty' }, { status: 400 });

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

  const response: LoginUser = await gRequest<LoginUser>('http://localhost:8080/graphql', mutation, {
    phoneCountryCode: '+1',
    phoneNumber,
    code,
  });

  return createUserSession({
    request,
    token: response.loginUser.token,
  });
}

export { loader, action };
