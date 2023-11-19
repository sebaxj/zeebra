import { NextFunction, Request, Request, Response } from 'express';
import { ResolverData } from 'type-graphql';
import Container, { Service } from 'typedi';
import Jwt from '../types/jwt.types';
import { ErrorCode, HttpStatus } from '../utils/constants';
import { createLog, Logger } from '../utils/logger';
import response from '../utils/response';
import { JwtService } from './jwt.service';

export class Context extends Request {
  public jwt: Jwt;
}

export default class AuthService {
  public static middlewareAuthChecker(req: Request, res: Response, next: NextFunction) {
    // get authorization header from "Authorization" or "authorization"
    const authorizationHeader: string | string[] | undefined =
      req.headers.Authorization ?? req.headers.authorization;

    if (!authorizationHeader || Array.isArray(authorizationHeader)) {
      Logger.info(createLog('Authorization error', 'No authorization token found.', null));
      return res
        .status(HttpStatus.UNAUTHORIZED)
        .json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
    }

    const jwtService: JwtService = Container.get(JwtService);

    // confirm authorization header is a bearer token which exists
    const token: string[] = authorizationHeader.split(' ');
    if (token.length !== 2 || token[0] !== 'Bearer' || !token[1]) return false;

    try {
      const jwt: Jwt = jwtService.decodeJWT(token[1]);
      req.body.jwt = jwt;
      return next();
    } catch (error: unknown) {
      Logger.error(createLog(ErrorCode.JWT_DECODE_ERROR, `Token: ${token[1]}`, error));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, error, null));
    }
  }

  public static graphqlAuthChecker({ context }: ResolverData<Context>): boolean | Promise<boolean> {
    // get authorization header from "Authorization" or "authorization"
    const authorizationHeader: string | undefined =
      (context.headers as unknown as Record<string, string>).Authorization ??
      (context.headers as unknown as Record<string, string>).authorization;

    if (!authorizationHeader) return false;

    // confirm authorization header is a bearer token which exists
    const token: string[] = authorizationHeader.split(' ');
    if (token.length !== 2 || token[0] !== 'Bearer' || !token[1]) return false;

    const jwtService: JwtService = Container.get(JwtService);

    try {
      const jwt: Jwt = jwtService.decodeJWT(token[1]);
      context.jwt = jwt;
      return true;
    } catch (error: unknown) {
      Logger.error(createLog(ErrorCode.JWT_DECODE_ERROR, `Token: ${token[1]}`, error));
      return false;
    }
  }
}
