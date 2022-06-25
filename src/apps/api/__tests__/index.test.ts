// empty export statement to make this file a module
export {};

// import packages
const supertest: any = require('supertest');
const mongoose: any = require('mongoose');

// instance of expresss app
const app: any = require('../app.ts');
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

// Base Case
it('Testing to see if Jest works', () => {
    expect(1).toBe(1);
});

// Create two users in the database to use as test cases
let firstUser: any;
let secondUser: any;
it('Creating 2 users...', async () => {
    // create logged-in user
    const firstUser_username: string = 'indexTestUserLoggedIn';
    const firstUser_email: string = 'firstUser@empire.com';
    firstUser = await request
        .post('/user/')
        .send({ username: firstUser_username, email: firstUser_email })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.username).toBe(firstUser_username);
        });

    // create regualr user
    const secondUser_username: string = 'indexTestUserNormal';
    const secondUser_email: string = 'secondUser@empire.com';
    secondUser = await request
        .post('/user/')
        .send({ username: secondUser_username, email: secondUser_email })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.username).toBe(secondUser_username);
        });
});

// GET '/'
it("[INDEX] Test 1: GET '/': Homepage", async () => {
    let getHomepage: any = await request
        .get('/')
        .expect(200)
        .then((response: any) => {
            expect(response.body.renderLoggedOut).toStrictEqual(['Sign In', 'Log In']);
            expect(response.body.renderLoggedIn).toStrictEqual([
                'map',
                'personal posts',
                'friends posts',
                'saved posts',
                'recommended posts',
                'location',
            ]);
        });
});

// GET '/filter/[QUERY_STRING]'
it("[INDEX] Test 2: GET '/filter/[QUERY_STRING]': Filtered Homepage", async () => {
    // filters to test:
    const filter1: string = 'music';
    let getHomepageWithFilters: any = await request
        .get('/filter/?f=' + filter1)
        .expect(200)
        .then((response: any) => {
            expect(response.body.filters).toBe(filter1);
        });

    const filter2: string = 'cafe';
    getHomepageWithFilters = await request
        .get('/filter/?f=' + filter2)
        .expect(200)
        .then((response: any) => {
            expect(response.body.filters).toBe(filter2);
        });

    getHomepageWithFilters = await request
        .get('/filter/?f=' + filter1 + '&' + 'f=' + filter2)
        .expect(200)
        .then((response: any) => {
            expect(response.body.filters).toStrictEqual(['music', 'cafe']);
        });
});

// Delete tester users in database
it('Deleting 2 tester users...', async () => {
    // TODO: Change this to only delete user by id
    let deleteAllUsers: any = await request.delete('/user/all').expect(200);
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
    await mongoose.connection.close();
});
