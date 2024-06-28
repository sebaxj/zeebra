import { ActionFunctionArgs, TypedResponse, json } from '@remix-run/node';
import { gql, request as gRequest } from 'graphql-request';
import type { IRequestVerificationCode, VerificationCodeResponse } from '~/types';
import { flashError } from '~/utils/session.server';
import { getErrorMessage } from '~/utils/util';

export async function action({
  request,
}: ActionFunctionArgs): Promise<TypedResponse<VerificationCodeResponse>> {
  const formData: FormData = await request.formData();
  const phoneNumber: FormDataEntryValue | null = formData.get('phoneNumber');

  if (!phoneNumber) {
    const response = await flashError(request, 'Phone number is required', request.url);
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
      { phoneCountryCode: '+1', phoneNumber },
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
