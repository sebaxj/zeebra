import { ApiResponse } from 'zeebra-types';

/**
 * Function to generate a ResponseDto Object
 * @param data {any}
 * @param error {any}
 * @param meta {any}
 * @return {ResponseDto}
 */
export default function response(data: unknown, error: unknown, meta: unknown): ApiResponse {
  return {
    data,
    error,
    meta,
  };
}
