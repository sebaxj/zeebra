// import packages
import dotenv from 'dotenv';
dotenv.config();
import express, { Request, Response } from 'express';
import mongoose, { MongooseError } from 'mongoose';
import bodyParser from 'body-parser';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morganMiddleware from './middleware/morgan.middleware';
import { createLog, Logger } from './utils/logger';
import helment from 'helmet';
import hpp from 'hpp';
import csurf from 'csurf';
import tooBusy from 'toobusy-js';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { ErrorCode, HttpStatus, MAX_COOKIE_AGE, MONGO_CONN_TIMEOUT } from './utils/constants';
import { response } from './types/responseDto.interface';
import indexRoutes from './routes/index.routes';
import userRoutes from './routes/user.routes';
import postRoutes from './routes/posts.routes';
import waitlistRoutes from './routes/waitlist.routes';
// import commentRoutes from './routes/comment.routes';

// Express instance: 'app'
export const app = express();

// body parser to parse requests and responses
// parse requests of content-type - application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({ extended: true, limit: '4mb' }));
// parse requests of content-type - application/json
app.use(express.json({ limit: '1kb' }));

// use cookie-parser to parse cookies
app.use(cookieParser());

// secure HTTP headers
app.use(helment());

// prevent HTTP parameter pollution
app.use(hpp());

// use morgan to log requests
app.use(morganMiddleware);

// reduce fingerprinting
app.disable('x-powered-by');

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
app.use(function (req: Request, res: Response, next) {
  if (tooBusy()) {
    Logger.error(createLog(ErrorCode.SERVER_UNAVAILABLE, req.body, null));
    return res
      .status(HttpStatus.SERVER_UNAVAILABLE)
      .json(response(null, ErrorCode.SERVER_UNAVAILABLE, null));
  }
  next();
});

// send fetch requests to the router
app.use('/', indexRoutes);
app.use('/user', userRoutes);
app.use('/p', postRoutes);

// swagger configuration
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Zeebra.app API',
      version: '0.1.0',
      description: 'Backend servicing all the requests for the Zeebra.app website and mobile app.',
      copyright: '© 2023 Zeebra.app',
    },
    servers: [
      {
        url: 'http://localhost:8080',
      },
    ],
  },
  apis: ['**/*.ts'],
};
const specs = swaggerJsdoc(options);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs));

// use csurf to protect against CSRF attacks
// send csrf token as cookie
// secure: true - only send cookie over https
// httpOnly: true - prevent client side JS from reading the cookie
app.use(csurf({ cookie: { secure: true, httpOnly: false, maxAge: MAX_COOKIE_AGE } }));

app.use('/waitlist', waitlistRoutes);
// app.use('/comment', commentRoutes);

// create mongoose connection to MongoDB
mongoose
  .connect(process.env.MONGO_CONN_URL as string, {
    connectTimeoutMS: MONGO_CONN_TIMEOUT, // timeout after 3 seconds
  })
  .then(() => {
    // check for successful connection to db
    Logger.info('Database connected.');
  })
  .catch((err: MongooseError) => {
    Logger.info('Cannot connect to the database!', err);
    process.exit();
  });

const MongoService = require('./services/mongo.service');
MongoService.init();
