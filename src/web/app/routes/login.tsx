import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  TypedResponse,
  json,
  redirect,
} from '@remix-run/node';
import {
  FetcherWithComponents,
  useFetcher,
  useNavigation,
  useSearchParams,
} from '@remix-run/react';
import { gql, request as gRequest } from 'graphql-request';
import React, { useEffect, useMemo, useRef } from 'react';
import Button from '~/components/Button';
import Loading from '~/components/Loading';
import loginStyles from '~/styles/login.module.css';
import indexStyles from '~/styles/index.module.css';
import { createUserSession, getToken } from '~/utils/session.server';
import { getErrorMessage } from '~/utils/util';
import { ActionError, AtLeastOne, IUpdateEventRSVP, VerificationCodeResponse } from '~/types';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '~/components/ui/input-otp';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import SMSResendCode from '~/components/SMSResendCode';

async function loader({ request }: LoaderFunctionArgs): Promise<TypedResponse<never> | null> {
  const token: string | undefined = await getToken(request);
  if (token) return redirect('/map');
  return null;
}

export default function LoginRoute(): JSX.Element {
  const phoneNumberFetcher: FetcherWithComponents<VerificationCodeResponse & ActionError> =
    useFetcher();
  const loginFetcher: FetcherWithComponents<ActionError> = useFetcher();
  const [searchParams] = useSearchParams();
  const navigation = useNavigation();
  const [code, setCode] = React.useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);

  const submitText: string = useMemo(
    () => (searchParams.has('eventid') && searchParams.has('rsvp') ? 'RSVP' : 'VERIFY'),
    [searchParams],
  );

  const headerText: string = useMemo(() => {
    if (!phoneNumberFetcher.data) return 'Login';
    let text: string = 'Verify code';
    if (searchParams.has('eventid') && searchParams.has('rsvp')) {
      text += ` to RSVP ${searchParams.get('rsvp') === 'yes' ? '\uD83D\uDC4D' : '\uD83D\uDC4E'}`;
    }
    text += ':';

    return text;
  }, [phoneNumberFetcher.data, searchParams]);

  // focus on the input when the page loads/refreshes
  useEffect(() => {
    inputRef.current?.focus();
  }, [navigation.state]);

  if (navigation.state !== 'idle') {
    return <Loading />;
  }

  return (
    <div className={indexStyles.container}>
      {!phoneNumberFetcher.data ? (
        <h1 className={loginStyles.header}>{headerText}</h1>
      ) : (
        <h3 className={loginStyles.subHeader}>{headerText}</h3>
      )}

      {phoneNumberFetcher.data?.error ??
        (loginFetcher.data?.error && (
          <div className={loginStyles.error}>
            {phoneNumberFetcher.data?.error ?? loginFetcher.data.error}
          </div>
        ))}

      {!phoneNumberFetcher.data && (
        <phoneNumberFetcher.Form
          className={loginStyles.content}
          method="post"
          action="request-code"
        >
          <input
            ref={inputRef}
            id="phoneNumber"
            required
            name="phoneNumber"
            type="tel"
            autoComplete="tel"
            placeholder="Phone Number"
            onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
              if (event.key === 'Enter') {
                buttonRef.current?.click();
              }
            }}
          />

          <Button ref={buttonRef} type="submit" disabled={phoneNumberFetcher.state !== 'idle'}>
            SEND CODE
          </Button>
        </phoneNumberFetcher.Form>
      )}
      {phoneNumberFetcher.data?.phoneCountryCode && phoneNumberFetcher.data.phoneNumber && (
        <loginFetcher.Form method="post" className={loginStyles.content}>
          <div className={loginStyles.otp}>
            <InputOTP
              maxLength={6}
              pattern={REGEXP_ONLY_DIGITS}
              autoFocus
              value={code}
              onChange={setCode}
              onComplete={() => {
                if (!phoneNumberFetcher.data?.firstName) {
                  firstNameRef.current?.focus();
                } else {
                  buttonRef.current?.click();
                }
              }}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          <input type="hidden" name="code" value={code} />
          <SMSResendCode
            phoneCountryCode={phoneNumberFetcher.data.phoneCountryCode}
            phoneNumber={phoneNumberFetcher.data.phoneNumber}
          />

          {!phoneNumberFetcher.data.firstName && (
            <>
              <input
                ref={firstNameRef}
                id="firstName"
                required
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="First Name"
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
                  if (event.key === 'Enter') lastNameRef.current?.click();
                }}
              />
              <input
                ref={lastNameRef}
                id="lastName"
                required
                name="lastName"
                type="text"
                autoComplete="family-name"
                placeholder="Last Name"
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
                  if (event.key === 'Enter') buttonRef.current?.click();
                }}
              />
            </>
          )}
          <input
            type="hidden"
            name="phoneCountryCode"
            value={phoneNumberFetcher.data.phoneCountryCode}
          />
          <input type="hidden" name="phoneNumber" value={phoneNumberFetcher.data.phoneNumber} />
          <Button ref={buttonRef} type="submit" disabled={loginFetcher.state !== 'idle'}>
            {submitText}
          </Button>
        </loginFetcher.Form>
      )}
    </div>
  );
}

interface LoginUser {
  loginUser?: {
    token: string;
  };
}
interface CreateUser {
  createUser?: {
    token: string;
  };
}
type User = AtLeastOne<LoginUser & CreateUser, 'loginUser' | 'createUser'>;

async function action({ request }: ActionFunctionArgs): Promise<TypedResponse<ActionError>> {
  const formData: FormData = await request.formData();
  const {
    phoneCountryCode,
    phoneNumber,
    code,
    firstName,
    lastName,
  }: Record<string, FormDataEntryValue> = Object.fromEntries(formData);

  if (!phoneNumber) {
    return json({ error: 'Phone Number is required' });
  }

  if (!code) {
    return json({ error: 'Verification code is required' });
  }

  // eslint-disable-next-line @typescript-eslint/no-base-to-string
  if (firstName && !/^[a-zA-Z]+$/.test(firstName.toString())) {
    return json({ error: 'First Name must contain all letters' });
  }

  // eslint-disable-next-line @typescript-eslint/no-base-to-string
  if (lastName && !/^[a-zA-Z]+$/.test(lastName.toString())) {
    return json({ error: 'Last Name must contain all letters' });
  }

  let mutation: string;
  let response: User;

  try {
    if (firstName && lastName) {
      // user does not exist, create a new user
      mutation = gql`
        mutation CreateUser(
          $firstName: String!
          $lastName: String!
          $phoneCountryCode: String!
          $phoneNumber: String!
          $code: String!
        ) {
          createUser(
            data: {
              firstName: $firstName
              lastName: $lastName
              phoneCountryCode: $phoneCountryCode
              phoneNumber: $phoneNumber
              code: $code
            }
          ) {
            token
          }
        }
      `;
      response = await gRequest<User>(`${process.env.API_URL}/graphql`, mutation, {
        firstName,
        lastName,
        phoneCountryCode,
        phoneNumber,
        code,
      });
    } else {
      // user exists, login
      mutation = gql`
        mutation Login($phoneCountryCode: String!, $phoneNumber: String!, $code: String!) {
          loginUser(
            data: { phoneCountryCode: $phoneCountryCode, phoneNumber: $phoneNumber, code: $code }
          ) {
            token
          }
        }
      `;
      response = await gRequest<User>(`${process.env.API_URL}/graphql`, mutation, {
        phoneCountryCode: '+1',
        phoneNumber,
        code,
      });
    }

    /*
     * If the request URL contains query parameters, it is assumed that the user is
     * submitting a verification code along with additional data.
     */
    const params = new URLSearchParams(new URL(request.url).search);
    const eventid: string | null = params.get('eventid');
    const rsvp: string | null = params.get('rsvp');
    const token: string = response.createUser?.token ?? response.loginUser?.token ?? '';

    // if there are eventid and rsvp query parameters, RSVP to the event
    if (eventid && rsvp) {
      let commitResponse: TypedResponse<never>;
      try {
        mutation = gql`
          mutation UpdateEventRSVP($rsvp: String!, $id: ID!) {
            updateEventRSVP(rsvp: $rsvp, id: $id) {
              id
            }
          }
        `;

        await gRequest<IUpdateEventRSVP>(
          `${process.env.API_URL}/graphql`,
          mutation,
          {
            id: eventid,
            rsvp,
          },
          { authorization: `Bearer ${token}` },
        );
      } finally {
        commitResponse = await createUserSession({ request, token, url: `/event/${eventid}` });
      }
      return commitResponse;
    }

    return await createUserSession({
      request,
      token,
    });
  } catch (err: unknown) {
    return json({ error: getErrorMessage(err) ?? 'An unknown error occurred' });
  }
}

export { loader, action };
