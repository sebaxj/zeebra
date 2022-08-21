/**
 * Typed request body interface for Express.js
 */
export interface TypedRequestBody<T> extends Express.Request {
  body: T;
  params: T;
  // query: T;
  cookies: T;
}
