// import packages
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
import cookieParser from 'cookie-parser';

// Express instance: 'app'
export const app = express();

// body parser to parse requests and responses
// parse requests of content-type - application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({ extended: true }));
// parse requests of content-type - application/json
app.use(express.json());

// use cookie-parser to parse cookies
app.use(cookieParser());

// cors options and initiation
const corsOptions = {
    origin: 'http://localhost:8080',
};
app.use(cors(corsOptions));

// import routes
const indexRoutes = require('./routes/index.routes.ts');
const userRoutes = require('./routes/user.routes.ts');
const postRoutes = require('./routes/posts.routes.ts');

// send fetch requests to the router
app.use('/', indexRoutes);
app.use('/filter', indexRoutes);
app.use('/user', userRoutes);
app.use('/p', postRoutes);

// create mongoose connection to MongoDB
mongoose
    .connect(process.env.MONGO_CONN_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    })
    .then(() => {
        // check for successful connection to db
        console.log('Database connected:', process.env.MONGO_CONN_URL);
    })
    .catch((err: any) => {
        console.log('Cannot connect to the database!', err);
        process.exit();
    });
