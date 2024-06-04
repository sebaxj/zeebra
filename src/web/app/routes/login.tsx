import { ActionFunctionArgs, LoaderFunctionArgs, TypedResponse, redirect } from '@remix-run/node';
import {
  FetcherWithComponents,
  Form,
  useFetcher,
  useLoaderData,
  useNavigation,
  useSearchParams,
} from '@remix-run/react';
import { gql, request as gRequest } from 'graphql-request';
import React, { useEffect, useMemo, useRef } from 'react';
import Button from '~/components/Button';
import Loading from '~/components/Loading';
import loginStyles from '~/styles/login.module.css';
import indexStyles from '~/styles/index.module.css';
import { createUserSession, flashError, getFlashError, getToken } from '~/utils/session.server';
import { getErrorMessage } from '~/utils/util';
import { AtLeastOne, IUpdateEventRSVP, VerificationCodeResponse } from '~/types';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '~/components/ui/input-otp';
import { REGEXP_ONLY_DIGITS } from 'input-otp';

async function loader({ request }: LoaderFunctionArgs): ReturnType<typeof getFlashError> {
  const token: string | undefined = await getToken(request);
  if (token) return redirect('/map');

  return getFlashError(request);
}

export default function LoginRoute(): JSX.Element {
  const { error } = useLoaderData<typeof loader>();
  const phoneNumberFetcher: FetcherWithComponents<VerificationCodeResponse> = useFetcher();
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

      {error && <div className={loginStyles.error}>{error}</div>}

      {!phoneNumberFetcher.data ? (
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
              if (event.key === 'Enter') buttonRef.current?.click();
            }}
          />

          <Button ref={buttonRef} type="submit">
            SEND CODE
          </Button>
        </phoneNumberFetcher.Form>
      ) : (
        <Form method="post" className={loginStyles.content}>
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
          <input type="hidden" name="phoneNumber" value={phoneNumberFetcher.data.phoneNumber} />
          <Button ref={buttonRef} type="submit">
            {submitText}
          </Button>
        </Form>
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

async function action({ request }: ActionFunctionArgs): Promise<TypedResponse<never>> {
  const formData: FormData = await request.formData();
  console.log(formData);
  const { phoneNumber, code, firstName, lastName }: Record<string, FormDataEntryValue> =
    Object.fromEntries(formData);
  const referrer: string = request.headers.get('referer') ?? '/login';

  if (!phoneNumber) {
    const response = await flashError(request, 'Phone number is required', referrer);
    return response;
  }

  if (!code) {
    const response = await flashError(request, 'Verification code is required', referrer);
    return response;
  }

  let mutation: string;
  let response: User;
  let eventid: string | undefined;
  let rsvp: string | undefined;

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
      response = await gRequest<User>('http://localhost:8080/graphql', mutation, {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        phoneCountryCode: '+1',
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
      response = await gRequest<User>('http://localhost:8080/graphql', mutation, {
        phoneCountryCode: '+1',
        phoneNumber,
        code,
      });
    }

    /*
     * If the request URL contains query parameters, it is assumed that the user is
     * submitting a verification code along with additional data.
     */
    const params: string[] | undefined = request.url.split('?')[1]?.split('&') as
      | string[]
      | undefined;
    if (params) {
      for (const param of params) {
        const [key, value] = param.split('=');
        if (key === 'eventid') eventid = value;
        if (key === 'rsvp') rsvp = value;
      }
    }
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
          'http://localhost:8080/graphql',
          mutation,
          {
            id: eventid,
            rsvp,
          },
          { authorization: `Bearer ${token}` },
        );
      } finally {
        commitResponse = await createUserSession({ request, token, url: `/map/event/${eventid}` });
      }
      return commitResponse;
    }

    return await createUserSession({
      request,
      token,
    });
  } catch (err: unknown) {
    return await flashError(request, getErrorMessage(err) ?? 'An unknown error occurred', referrer);
  }
}

export { loader, action };
