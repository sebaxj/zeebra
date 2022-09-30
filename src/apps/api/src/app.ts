// import packages
import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import mongoose, { MongooseError } from 'mongoose';
import bodyParser from 'body-parser';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morganMiddleware from './middleware/morgan.middleware';
import { Logger } from './utils/logger';
import helment from 'helmet';
import hpp from 'hpp';
import csurf from 'csurf';

// Express instance: 'app'
export const app = express();

// body parser to parse requests and responses
// parse requests of content-type - application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({ extended: true }));
// parse requests of content-type - application/json
app.use(express.json());

// use cookie-parser to parse cookies
app.use(cookieParser());

// secure HTTP headers
app.use(helment());

// prevent HTTP parameter pollution
app.use(hpp());

// use csurf to protect against CSFR attacks
app.use(csurf({ cookie: { httpOnly: true, sameSite: 'strict' } }));

// use morgan to log requests
app.use(morganMiddleware);

// cors options and initialization
const corsOptions = {
  origin: 'http://localhost:8080',
};
app.use(cors(corsOptions));

// import routes
import indexRoutes from './routes/index.routes';
import userRoutes from './routes/user.routes';
import postRoutes from './routes/posts.routes';
import commentRoutes from './routes/comment.routes';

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
