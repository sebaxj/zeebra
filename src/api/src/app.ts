import 'reflect-metadata';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import mongoose, { MongooseError } from 'mongoose';
import helmet from 'helmet';
import hpp from 'hpp';
import tooBusy from 'toobusy-js';
import { createRequestHandler } from '@remix-run/express';
import cors from 'cors';
import { Container } from 'typedi';
import { graphqlHTTP } from 'express-graphql';
import { buildSchema } from 'type-graphql';
import morganMiddleware from './middleware/morgan.middleware.js';
import { createLog, Logger } from './utils/logger.js';
import { ErrorCode, HttpStatus, MONGO_CONN_TIMEOUT } from './utils/constants.js';
import response from './utils/response.js';
import userRoutes from './routes/users.routes.js';
import UserController from './controllers/user.controller.js';
import EventController from './controllers/event.controller.js';
import VerificationController from './controllers/verification.controller.js';
import AuthService from './services/auth.service.js';
import * as build from './frontend/index.js';

dotenv.config();

async function bootstrap(app: ReturnType<typeof express>): Promise<void> {
  // parse requests of content-type - application/json
  app.use(express.json({ limit: '2kb' }));

  // secure HTTP headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'default-src': ["'self'"],
          'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://api.mapbox.com'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://api.tiles.mapbox.com'],
          'img-src': ["'self'", 'data:'],
          'connect-src': [
            "'self'",
            'https://api.mapbox.com',
            'https://events.mapbox.com',
            'https://nominatim.openstreetmap.org',
          ],
          'worker-src': ["'self'", 'blob:'],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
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

  // send API requests to the router
  app.use('/users', userRoutes);
  /* eslint-disable @typescript-eslint/no-misused-promises */
  app.use(
    '/graphql',
    graphqlHTTP({
      schema,
      graphiql: process.env.NODE_ENV === 'development',
    }),
  );
  /* eslint-enable @typescript-eslint/no-misused-promises */

  if (process.env.NODE_ENV !== 'development') {
    // serve static files from the Remix build
    app.use('/build', express.static('public/build'));
    app.use('/zeebra.webp', express.static('public/zeebra.webp'));
    app.use('/apple-touch-icon-precomposed.png', express.static('public/zeebra.webp'));
    app.use('/apple-touch-icon.png', express.static('public/zeebra.webp'));
    app.use('/favicon.ico', express.static('public/zeebra.webp'));

    // catch-all route to serve Remix app
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    app.all('*', createRequestHandler({ build }));
  }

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

const app: ReturnType<typeof express> = express();
bootstrap(app).catch(Logger.error);

export default app;
