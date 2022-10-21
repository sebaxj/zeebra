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
// import csurf from 'csurf';
import tooBusy from 'toobusy-js';
import expressSession from 'express-session';
import { CloudfrontService } from './services/cloudfront.service';

// Express instance: 'app'
export const app = express();

// body parser to parse requests and responses
// parse requests of content-type - application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({ extended: true, limit: '1kb' }));
// parse requests of content-type - application/json
app.use(express.json({ limit: '1kb' }));

// manage session cookies
app.use(
  expressSession({
    secret: process.env.EXPRESS_SESSION_SECRET as string,
    cookie: {
      httpOnly: true,
      secure: true,
      domain: 'the-map-project.com',
      path: '/',
      // Cookie will expire in 1 hour from when it's generated
      expires: new Date(Date.now() + 60 * 60 * 1000),
    },
  }),
);

// use cookie-parser to parse cookies
app.use(cookieParser());

// secure HTTP headers
app.use(helment());

// prevent HTTP parameter pollution
app.use(hpp());

// TODO: enable this
// use csurf to protect against CSFR attacks
// app.use(csurf({ cookie: { httpOnly: true, sameSite: 'strict', secure: true } }));

// use morgan to log requests
app.use(morganMiddleware);

// reduce fingerprinting
app.disable('x-powered-by');

// cors options and initialization
const corsOptions = {
  origin: 'http://localhost:8080',
};
app.use(cors(corsOptions));

// TODO: remove
// TEST
const test = async () => {
  const cloudFront = new CloudfrontService();
  const singedCookie = await cloudFront.getSignedCookie('d3diwyavrqt8mp.cloudfront.net');
  console.log({ singedCookie });
};
test();

// import routes
import indexRoutes from './routes/index.routes';
import userRoutes from './routes/user.routes';
import postRoutes from './routes/posts.routes';
import commentRoutes from './routes/comment.routes';
import { ErrorCode, HttpStatus } from './utils/constants';
import { response } from './interfaces/responseDto.interface';

// middleware which blocks requests when we're too busy
app.use(function (req: Request, res: Response, next) {
  if (tooBusy()) {
    Logger.error(createLog(ErrorCode.SERVER_UNAVAILABLE, req.body, null));
    return res.status(HttpStatus.SERVER_UNAVAILABLE).json(response(null, ErrorCode.SERVER_UNAVAILABLE, null));
  } else {
    next();
  }
});

// send fetch requests to the router
app.use('/', indexRoutes);
app.use('/filter', indexRoutes);
app.use('/user', userRoutes);
app.use('/p', postRoutes);
app.use('/comment', commentRoutes);

// create mongoose connection to MongoDB
mongoose
  .connect(process.env.MONGO_CONN_URL as string, {
    connectTimeoutMS: 3000, // timeout after 3 seconds
  })
  .then(() => {
    // check for successful connection to db
    Logger.info('Database connected.');
  })
  .catch((err: MongooseError) => {
    Logger.info('Cannot connect to the database!', err);
    process.exit();
  });
