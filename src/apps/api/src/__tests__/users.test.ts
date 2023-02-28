// import packages
import supertest from 'supertest';
import mongoose from 'mongoose';

// instance of expresss app
import { app } from '../app';
const request: any = supertest(app);

// set timeout
jest.setTimeout(10000);

// Connect to Mongoose
beforeEach(async () => {
  await mongoose.connect(process.env.MONGO_CONN_URL as string, {
    connectTimeoutMS: 3000, // connection timeout of 3 seconds
  });
});

// Base Case
it('Testing to see if Jest works', () => {
  expect(1).toBe(1);
});

// Create two users in the database
// POST '/'
// it("[USER] Test 2: POST '/': Create a new user (200 OK)", async () => {
//   // create first valid user
//   firstUser_loggedIn = await request
//     .post('/user/')
//     .send({ username: firstUser_username, email: firstUser_email })
//     .expect(200)
//     .then((response: any) => {
//       expect(response.body.status).toBe('success');
//       expect(response.body.username).toBe(firstUser_username);
//     });

//   // create second valid user
//   secondUser = await request
//     .post('/user/')
//     .send({ username: secondUser_username, email: secondUser_email })
//     .expect(200)
//     .then((response: any) => {
//       expect(response.body.status).toBe('success');
//       expect(response.body.username).toBe(secondUser_username);
//     });

//   // attempt to create a user with a DUPLICATE USERNAME (secondUser)
//   const thirdUser_invalid_email: string = 'thirdUser@empire.com';
//   let thirdUser_invalid: any = await request
//     .post('/user/')
//     .send({ username: secondUser_email, email: thirdUser_invalid_email })
//     .expect(400)
//     .then((response: any) => {
//       expect(response.body.status).toBe('Error: ' + secondUser_username + ' already exists!');
//     });

//   // attempt to create a user with a DUPLICATE EMAIL
//   const fourthUser_invalid_username: string = 'validUsername3';
//   let fourthUser_invalid: any = await request
//     .post('/user/')
//     .send({ username: fourthUser_invalid_username, email: secondUser_email })
//     .expect(400)
//     .then((response: any) => {
//       expect(response.body.status).toBe('Error: ' + secondUser_email + ' already exists!');
//     });

//   // attempt to create a user with a DUPLICATE USERNAME and a DUPLICATE EMAIL
//   let fifthUser_invalid: any = await request
//     .post('/user/')
//     .send({ username: secondUser_username, email: secondUser_email })
//     .expect(400)
//     .then((response: any) => {
//       expect(response.body.status).toStrictEqual(
//         'Error: ' + secondUser_username + ' or ' + secondUser_email + ' already exists!',
//       );
//     });
// });

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
  await mongoose.connection.close();
});
