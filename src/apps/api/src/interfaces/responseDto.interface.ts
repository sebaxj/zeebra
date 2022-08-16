/**
 * ResponseDto interface
 */
export interface ResponseDto {
    /**
     * Data returned in the response DTO.
     * Contains the body  of the request if  successful, null otherwise.
     */
    data: any;
    /**
     * Error report returned in the response DTO.
     * Contains the error code and summary, null otherwise.
     */
    error: any;
    /**
     * Meta data returned in the response DTO.
     * Contains meta data relevant to the returned response, null otherwise.
     */
    meta: any;
}

/**
 * Constant for 404 Unauthorized
 */
export const UNAUTHORIZED_ERROR: string = 'Error: Unauthorized. No token found.';

/**
 * Function to generate a ResponseDto Object
 * @param data {any}
 * @param error {any}
 * @param meta {any}
 * @return {ResponseDto}
 */
export function response(data: any, error: any, meta: any): ResponseDto {
    return {
        data: data,
        error: error,
        meta: meta,
    };
}
