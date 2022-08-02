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

// Base Case
it('Testing to see if Jest works', () => {
    expect(1).toBe(1);
});

// GET '/'
it("[USER] Test 1: GET '/': No Page Found (404 ERROR)", async () => {
    let getHomepage: any = await request
        .get('/')
        .expect(404)
        .then((response: any) => {
            expect(response.body.message).toBe('No Page Found');
        });
});

// variables to store user constants
let firstUser_loggedIn: any;
const firstUser_username: string = 'validUsername1';
let firstUser_email: string = 'firstUser@empire.com';
let secondUser: any;
const secondUser_username: string = 'validUsername1';
const secondUser_email: string = 'secondUser@empire.com';

// TODO: abstract individual tests to individual methods
// Create two users in the database
// POST '/'
it("[USER] Test 2: POST '/': Create a new user (200 OK)", async () => {
    // create first valid user
    firstUser_loggedIn = await request
        .post('/user/')
        .send({ username: firstUser_username, email: firstUser_email })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.username).toBe(firstUser_username);
        });

    // create second valid user
    secondUser = await request
        .post('/user/')
        .send({ username: secondUser_username, email: secondUser_email })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.username).toBe(secondUser_username);
        });

    // attempt to create a user with a DUPLICATE USERNAME (secondUser)
    const thirdUser_invalid_email: string = 'thirdUser@empire.com';
    let thirdUser_invalid: any = await request
        .post('/user/')
        .send({ username: secondUser_email, email: thirdUser_invalid_email })
        .expect(400)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: ' + secondUser_username + ' already exists!');
        });

    // attempt to create a user with a DUPLICATE EMAIL
    const fourthUser_invalid_username: string = 'validUsername3';
    let fourthUser_invalid: any = await request
        .post('/user/')
        .send({ username: fourthUser_invalid_username, email: secondUser_email })
        .expect(400)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: ' + secondUser_email + ' already exists!');
        });

    // attempt to create a user with a DUPLICATE USERNAME and a DUPLICATE EMAIL
    let fifthUser_invalid: any = await request
        .post('/user/')
        .send({ username: secondUser_username, email: secondUser_email })
        .expect(400)
        .then((response: any) => {
            expect(response.body.status).toStrictEqual(
                'Error: ' + secondUser_username + ' or ' + secondUser_email + ' already exists!',
            );
        });
});

// TODO: abstract individual tests to individual methods
// GET '/:username'
it("[USER] Test 3: GET '/:username': Get a user (200 OK)", async () => {
    // get first user
    let get_firstUser_loggedIn: any = await request
        .get('/user/' + firstUser_username)
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });

    // get second user
    let get_secondUser: any = await request
        .get('/user/' + secondUser_username)
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });

    // get a user which DOESN'T EXIST
    const invalidUser_username: string = 'invalidUser';
    let get_invalidUser: any = await request
        .get('/user/' + invalidUser_username)
        .expect(400)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: ' + invalidUser_username + " doesn't exist!");
        });
});

// TODO: abstract individual tests to individual methods
// PUT '/:username'
it("[USER] Test 4: PUT '/:username': Update a user", async () => {
    // put first user (logged in, but same email: invalid)
    firstUser_loggedIn = await request
        .put('/user/' + firstUser_username)
        .send({ email: firstUser_email })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: new email must be different than your old email!');
        });

    // put first user (logged in: valid)
    firstUser_email = 'firstUserNewEmail@empire.com';
    firstUser_loggedIn = await request
        .put('/user/' + firstUser_username)
        .send({ email: firstUser_email })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });

    // put second user (not logged in: invalid) TODO: should the HTTP response be 403 or 401?
    const secondUser_invalid_newEmail: string = 'secondUserNewEmail@empire.com';
    let secondUser_invalidPUT: any = await request
        .put('/user/' + secondUser_username)
        .send({ email: secondUser_invalid_newEmail })
        .expect(401)
        .then((response: any) => {
            expect(response.body.status).toBe(
                'Error: ' + secondUser_username + ' not authorized. You must log in to make changes!',
            );
        });
});

// TODO: abstract individual tests to individual methods
// GET '/:username'
it("[USER] Test 5: GET '/:username': Get an updated user", async () => {
    // get first user
    let get_firstUser_loggedIn: any = await request
        .get('/user/' + firstUser_username)
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });

    // get second user
    let get_secondUser: any = await request
        .get('/user/' + secondUser_username)
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });

    // get a user which DOESN'T EXIST
    const invalidUser_username: string = 'invalidUser';
    let get_invalidUser: any = await request
        .get('/user/' + invalidUser_username)
        .expect(400)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: ' + invalidUser_username + " doesn't exist!");
        });
});

// TODO: abstract individual tests to individual methods
// DELETE '/:username'
it("[USER] Test 6: DELETE '/:username': Delete a user", async () => {
    // delete a  user who is logged in
    let delete_firstUser: any = await request
        .delete('/user/' + firstUser_username)
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });

    // delete a user who ISN'T logged in
    let delete_secondUser: any = await request
        .delete('/user/' + secondUser_username)
        .expect(401)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: access denied!');
        });

    // delete a user which DOESN'T EXIST
    const invalidUser_username: string = 'invalidUser';
    let delete_invalidUser: any = await request
        .delete('/user/' + invalidUser_username)
        .expect(400)
        .then((response: any) => {
            expect(response.body.status).toBe('Error: ' + invalidUser_username + " doesn't exist!");
        });

    // TODO: log into second user and delete second user
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
    await mongoose.connection.close();
});
