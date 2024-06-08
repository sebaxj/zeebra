import 'reflect-metadata';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import mongoose, { MongooseError } from 'mongoose';
import bodyParser from 'body-parser';
import cors from 'cors';
import morganMiddleware from './middleware/morgan.middleware';
import { createLog, Logger } from './utils/logger';
import helment from 'helmet';
import hpp from 'hpp';
import tooBusy from 'toobusy-js';
import { createRequestHandler } from '@remix-run/express';
import { ErrorCode, HttpStatus, MONGO_CONN_TIMEOUT } from './utils/constants';
import response from './utils/response';
// import indexRoutes from './routes/index.routes';
import userRoutes from './routes/users.routes';
import Container from 'typedi';
import { graphqlHTTP } from 'express-graphql';
import { buildSchema } from 'type-graphql';
import UserController from './controllers/user.controller';
import EventController from './controllers/event.controller';
import VerificationController from './controllers/verification.controller';
import AuthService from './services/auth.service';
import * as build from './frontend/index.js';

dotenv.config();

async function bootstrap(app: ReturnType<typeof express>): Promise<void> {
  // body parser to parse requests and responses
  // parse requests of content-type - application/x-www-form-urlencoded
  app.use(bodyParser.urlencoded({ extended: true, limit: '18mb' }));
  // parse requests of content-type - application/json
  app.use(express.json({ limit: '2kb' }));

  // secure HTTP headers
  app.use(
    process.env.NODE_ENV === 'development'
      ? helment({
          contentSecurityPolicy: {
            directives: {
              ...helment.contentSecurityPolicy.getDefaultDirectives(),
              'default-src': ["'self'", "'unsafe-inline'"],
              'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
            },
          },
        })
      : helment(),
  );

  // prevent HTTP parameter pollution
  app.use(hpp());

  // use morgan to log requests
  app.use(morganMiddleware);

  // cors options and initialization
  // origin: true allows all origins
  // credentials: true allows cookies to be sent
  const corsOptions = {
    origin: true,
    credentials: true,
    optionSuccessStatus: 200,
  };
  app.use(cors(corsOptions));

  // middleware which blocks requests when we're too busy
  if (process.env.NODE_ENV !== 'development') {
    app.use((req: Request, res: Response, next) => {
      if (tooBusy()) {
        Logger.error(createLog(ErrorCode.SERVER_UNAVAILABLE, JSON.stringify(req), null));
        return res
          .status(HttpStatus.SERVER_UNAVAILABLE)
          .json(response(null, ErrorCode.SERVER_UNAVAILABLE, null));
      }
      return next();
    });
  }

  // build GraphQL Schema
  const schema = await buildSchema({
    resolvers: [UserController, EventController, VerificationController],
    validate: false,
    authMode: process.env.NODE_ENV === 'development' ? 'error' : 'null',
    authChecker: AuthService.graphqlAuthChecker,
    container: Container,
  });

  // send fetch requests to the router
  // app.use('/', indexRoutes);
  app.use('/users', userRoutes);
  app.use(
    '/graphql',
    graphqlHTTP({
      schema,
      graphiql: process.env.NODE_ENV === 'development',
    }),
  );

  // serve static files from the Remix build
  app.use(express.static('build/client'));

  // catch-all route to serve Remix app
  app.all('*', createRequestHandler({ build }));

  const MONGO_URL: string =
    process.env.NODE_ENV === 'development'
      ? `mongodb://${process.env.MONGODB_USERNAME}:${process.env.MONGODB_PASSWORD}@${process.env.MONGODB_HOST}:${process.env.MONGODB_DOCKER_PORT}/${process.env.MONGODB_DATABASE}?authSource=admin`
      : `mongodb+srv://${process.env.MONGODB_USERNAME}:${process.env.MONGODB_PASSWORD}@${process.env.MONGODB_HOST}/${process.env.MONGODB_DATABASE}?retryWrites=true&w=majority`;

  // create mongoose connection to MongoDB
  Logger.info(`Connecting to MongoDB at: ${MONGO_URL}`);
  mongoose
    .connect(MONGO_URL, { connectTimeoutMS: MONGO_CONN_TIMEOUT })
    .then(() => {
      // check for successful connection to db
      Logger.info('Database connected.');
    })
    .catch((err: MongooseError) => {
      Logger.error('Cannot connect to the database!', err);
      process.exit();
    });
}

export const app: ReturnType<typeof express> = express();
bootstrap(app).catch(console.error);
