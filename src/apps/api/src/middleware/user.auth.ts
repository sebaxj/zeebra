/**
 * User Authentication middleware
 */
import * as bcrypt from 'bcrypt';
import { Response } from 'express';
import { TypedRequestBody } from '../interfaces/typedRequest.interface';
import * as jwt from 'jsonwebtoken';
import 'dotenv/config';
import { UNAUTHORIZED_ERROR, response } from '../interfaces/responseDto.interface';

/**
 * Verify a plaintext password against a hashed password and return verification
 * @param input
 * @param hashed
 * @return bool
 */
export async function verifyPassword(input: string, hashed: string): Promise<boolean> {
    return await bcrypt.compare(input, hashed);
}

/**
 * Authenticate a user using a JWT stored in a session cookie
 * @param req
 * @param res
 * @param next
 * @return void
 * @throws Error if the JWT is invalid
 */
export function userAuthenticator(req: TypedRequestBody<{ jwt: string }>, res: Response, next: any) {
    const token = req.cookies.jwt;
    if (token) {
        jwt.verify(token, process.env.JWT_SECRET as string, (err: any, decodedToken: any) => {
            if (err) {
                return res.status(401).json(response(null, err, null));
            } else {
                req.body.jwt = decodedToken;
                next();
            }
        });
    } else {
        return res.status(401).json(response(null, UNAUTHORIZED_ERROR, null));
    }
}
