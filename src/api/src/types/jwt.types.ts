import { JwtPayload } from 'jsonwebtoken';

export default class Jwt implements JwtPayload {
  public id: string;
  public username: string;
  public firstName: string;
  public lastName: string;
  public exp?: number;
}
