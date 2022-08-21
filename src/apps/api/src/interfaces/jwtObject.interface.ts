import * as jwt from 'jsonwebtoken';
/**
 * Typed JWT object interface
 */
export interface IJwtObject extends jwt.JwtPayload {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}
