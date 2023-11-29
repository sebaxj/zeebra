import supertest from 'supertest';
import mongoose from 'mongoose';

// instance of expresss app
import { app } from '../src/app';
const request: any = supertest(app);

// set timeout
jest.setTimeout(10000);

// Connect to Mongoose
beforeEach(async () => {
  await mongoose.connect(
    `mongodb://${process.env.MONGODB_USERNAME}:${process.env.MONGODB_PASSWORD}@${process.env.MONGODB_HOST}:${process.env.MONGODB_DOCKER_PORT}/${process.env.MONGODB_DATABASE}?authSource=admin`,
    {
      connectTimeoutMS: 3000, // timeout after 3 seconds
    },
  );
});

// Base Case
it('Testing to see if Jest works', () => {
  expect(1).toBe(1);
});

// Test the / endpoint
describe('Test the / endpoint', () => {
  it('Response should be 200', async () => {
    const response = await request.get('/');
    expect(response.status).toBe(200);
    expect(response.body).toBeTruthy();
  });
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
  await mongoose.connection.close();
});
