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
