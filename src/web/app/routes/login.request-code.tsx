import { ActionFunctionArgs, TypedResponse, json } from '@remix-run/node';
import { gql, request as gRequest } from 'graphql-request';
import { PhoneNumber, parsePhoneNumber } from 'libphonenumber-js/min';
import type { IRequestVerificationCode, VerificationCodeResponse } from '~/types';
import { flashError } from '~/utils/session.server';
import { getErrorMessage } from '~/utils/util';

export async function action({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<VerificationCodeResponse>> {
  const formData: FormData = await request.formData();
  const phoneNumber: FormDataEntryValue | undefined = formData.get('phoneNumber')?.toString();

  if (!phoneNumber) {
    const response = await flashError(request, 'Phone number is required', request.url);
    return response;
  }

  const parsedPhoneNumber: PhoneNumber = parsePhoneNumber(phoneNumber, 'US');
  if (!parsedPhoneNumber.isValid()) {
    const response = await flashError(request, 'Invalid phone number', request.url);
    return response;
  }

  const mutation: string = gql`
    query VerificationRequest($phoneCountryCode: String!, $phoneNumber: String!) {
      requestVerificationCode(
        data: { phoneCountryCode: $phoneCountryCode, phoneNumber: $phoneNumber }
      ) {
        firstName
        phoneCountryCode
        phoneNumber
      }
    }
  `;
  try {
    const response: IRequestVerificationCode = await gRequest<IRequestVerificationCode>(
      `${process.env.API_URL}/graphql`,
      mutation,
      {
        phoneCountryCode: `+${parsedPhoneNumber.countryCallingCode}`,
        phoneNumber: parsedPhoneNumber.nationalNumber,
      },
    );
    return json(response.requestVerificationCode);
  } catch (err: unknown) {
    return await flashError(
      request,
      getErrorMessage(err) ?? 'An unknown error occurred',
      request.headers.get('referer') ?? '/login',
    );
  }
}
