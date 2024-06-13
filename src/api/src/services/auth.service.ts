import { NextFunction, Request, Response } from 'express';
import { ResolverData } from 'type-graphql';
import { Container } from 'typedi';
import Jwt from '../types/jwt.types.js';
import { ErrorCode, HttpStatus } from '../utils/constants.js';
import { createLog, Logger } from '../utils/logger.js';
import response from '../utils/response.js';
import JwtService from './jwt.service.js';

export class Context {
  public jwt: Jwt;
}

export default class AuthService {
  public static extractTokenFromHeader(authHeader?: string): string | undefined {
    if (!authHeader) return undefined;

    const token: string[] = authHeader.split(' ');
    if (token.length !== 2 || token[0] !== 'Bearer' || !token[1]) return undefined;
    return token[1];
  }

  public static middlewareAuthChecker(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void | Response<any, Record<string, any>> {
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
    const token: string | undefined = AuthService.extractTokenFromHeader(authorizationHeader);

    if (!token) {
      Logger.info(createLog('Authorization error', 'No authorization token found.', null));
      return res
        .status(HttpStatus.UNAUTHORIZED)
        .json(response(null, ErrorCode.UNAUTHORIZED_ERROR, null));
    }

    try {
      const jwt: Jwt = jwtService.decodeJWT(token);
      req.body.jwt = jwt;
      return next();
    } catch (error: unknown) {
      Logger.error(createLog(ErrorCode.JWT_DECODE_ERROR, `Token: ${token[1]}`, error));
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response(null, error, null));
    }
  }

  public static graphqlAuthChecker({
    context,
  }: ResolverData<Context & Request>): boolean | Promise<boolean> {
    // get authorization header from "Authorization" or "authorization"
    const authorizationHeader: string | undefined =
      (context.headers as unknown as Record<string, string>).Authorization ??
      (context.headers as unknown as Record<string, string>).authorization;

    if (!authorizationHeader) return false;

    // confirm authorization header is a bearer token which exists
    const token: string | undefined = AuthService.extractTokenFromHeader(authorizationHeader);
    if (!token) return false;

    const jwtService: JwtService = Container.get(JwtService);

    try {
      const jwt: Jwt = jwtService.decodeJWT(token);
      context.jwt = jwt;
      return true;
    } catch (error: unknown) {
      Logger.error(createLog(ErrorCode.JWT_DECODE_ERROR, `Token: ${token[1]}`, error));
      return false;
    }
  }
}
