// empty export statement to make this file a module
export {};

// import packages
const supertest: any = require('supertest');
const mongoose: any = require('mongoose');

// instance of expresss app
// const app: any = require('../app.ts');
import { app } from '../app';
const request: any = supertest(app);

// set timeout
jest.setTimeout(10000);

// Connect to Mongoose
beforeEach(async () => {
    await mongoose.connect(process.env.MONGO_CONN_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    });
});

// Tests
it('Testing to see if Jest works', () => {
    expect(1).toBe(1);
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
    await mongoose.connection.close();
});
