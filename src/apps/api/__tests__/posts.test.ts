// empty export statement to make this file a module
export {};

// import packages
const supertest = require('supertest');
const mongoose = require('mongoose');

// instance of expresss app
const app = require('../app.ts');
const request = supertest(app);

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

// Base Case
it('Testing to see if Jest works', () => {
    expect(1).toBe(1);
});

// Create two users in the databse to use as test cases
let firstUser: any;
let secondUser: any;
it('Creating 2 users...', async () => {
    // create logged-in user
    firstUser = await request.post('/user/').send({ username: 'indexTestUserLoggedIn' });

    expect(firstUser.status).toBe(200);
    expect(firstUser.body.status).toBe('success');
    expect(firstUser.body.username).toBe('indexTestUserLoggedIn');

    // create regualr user
    secondUser = await request.post('/user/').send({ username: 'indexTestUserNormal' });

    expect(secondUser.status).toBe(200);
    expect(secondUser.body.status).toBe('success');
    expect(secondUser.body.username).toBe('indexTestUserNormal');
});

// GET '/'
it("[POSTS INDEX] Test 1: GET '/p/': No Page Available", async () => {
    let response: any = await request.get('/p/');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('success');
    expect(response.body.render).toBe("Page Isn't Available");
});

// Delete tester users in database
it('Deleting 2 tester users...', async () => {
    // TODO: Change this to only delete user by id
    let response: any = await request.delete('/user/all');

    expect(response.status).toBe(200);
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
    await mongoose.connection.close();
});
