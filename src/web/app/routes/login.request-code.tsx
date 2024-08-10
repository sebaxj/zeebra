import { ActionFunctionArgs, TypedResponse, json } from '@remix-run/node';
import { gql, request as gRequest } from 'graphql-request';
import { PhoneNumber, parsePhoneNumber } from 'libphonenumber-js/min';
import type { ActionError, IRequestVerificationCode, VerificationCodeResponse } from '~/types';
import { getErrorMessage } from '~/utils/util';

export async function action({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<VerificationCodeResponse | ActionError>> {
  const formData: FormData = await request.formData();
  const phoneNumber: FormDataEntryValue | undefined = formData.get('phoneNumber')?.toString();

  if (!phoneNumber) {
    return json({ error: 'Phone number is required' });
  }

  const parsedPhoneNumber: PhoneNumber = parsePhoneNumber(phoneNumber, 'US');
  if (!parsedPhoneNumber.isValid()) {
    return json({ error: 'Invalid phone number' });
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
    return json({ error: getErrorMessage(err) ?? 'An unknown error occurred' });
  }
}
