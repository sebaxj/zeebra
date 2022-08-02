// empty export statement to make this file a module
export {};

// import packages
const supertest: any = require('supertest');
const mongoose: any = require('mongoose');

// instance of expresss app
//  const app: any = require('../app.ts');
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

// Base Case
it('Testing to see if Jest works', () => {
    expect(1).toBe(1);
});

// Create two users in the databse to use as test cases
// variables to store user constants
let firstUser_loggedIn: any;
const firstUser_username: string = 'validUsername1';
let firstUser_email: string = 'firstUser@empire.com';
let secondUser: any;
const secondUser_username: string = 'validUsername1';
const secondUser_email: string = 'secondUser@empire.com';
it('Creating 2 users... (200 OK)', async () => {
    // create logged-in user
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
});

// GET '/'
it("[POSTS INDEX] Test 1: GET '/p/': No Page Available (200 OK)", async () => {
    let response: any = await request
        .get('/p/')
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.render).toBe('No Page Found');
        });
});

// variables to store posts
let imagePost_noAudio_noLoc: any;
let imagePost_noLoc: any;
let imagePost_noAudio: any;
let imagePost: any;
let videoPost_noAudio_noLoc: any;
let videoPost_noLoc: any;
let videoPost_noAudio: any;
let videoPost: any;
const songName: string = 'Titanium';
const locationName: string = 'Lower West Side, New York';

// POST '/'
it("[POSTS INDEX] Test 2: POST '/p/': Create a valid new IMAGE Post (200 OK)", async () => {
    // create a valid post from a logged in user account
    // TODO: check that user is logged in
    // image without audio or location
    imagePost_noAudio_noLoc = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(null);
            expect(response.body.audio).toBe(null);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // image with audio but no location
    imagePost_noLoc = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, audio: songName })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(null);
            expect(response.body.audio).toBe(songName);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // image with location but no audio
    imagePost_noAudio = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, location: locationName })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(locationName);
            expect(response.body.audio).toBe(null);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // image with location and audio
    imagePost = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, audio: songName, location: locationName })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(locationName);
            expect(response.body.audio).toBe(songName);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // TODO: image with tags but no tagged

    // TODO: image with tagged but no tags

    // TODO: image with tags and tagged
});

it("[POSTS INDEX] Test 3: POST '/p/': Create a valid new VIDEO Post (200 OK)", async () => {
    // create a valid post from a logged in user account
    // TODO: check that user is logged
    // video without audio or location
    videoPost_noAudio_noLoc = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, liked: [], saved: [] })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(null);
            expect(response.body.audio).toBe(null);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // video with audio but no location
    videoPost_noLoc = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, liked: [], saved: [] })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(null);
            expect(response.body.audio).toBe(songName);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // video with location but no audio
    videoPost_noAudio = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, liked: [], saved: [] })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(locationName);
            expect(response.body.audio).toBe(null);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // video with location and audio
    videoPost = await request
        .post('/p/')
        .send({ media: 'image', username: firstUser_username, liked: [], saved: [] })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
            expect(response.body.media).toBe('url');
            expect(response.body.username).toBe(firstUser_username);
            expect(response.body.location).toBe(locationName);
            expect(response.body.audio).toBe(songName);
            expect(response.body.tags).toStrictEqual([]);
            expect(response.body.tagged).toStrictEqual([]);
            expect(response.body.liked).toStrictEqual([]);
            expect(response.body.saved).toStrictEqual([]);
        });

    // TODO: video with tags but no tagged

    // TODO: video with tagged but no tags

    // TODO: video with tags and tagged
});

// POST '/'
it("[POSTS INDEX] Test 4: POST '/p/': Create an invalid new Post (400 ERROR)", async () => {
    // create an invalid post from a logged in user account
    // TODO: check that user is logged
    // TODO: invalid username
    // TODO: invalid username
    // TODO: invalid location
    // TODO: invalid audio
    // TODO: invalid tags
    // TODO: invalid tagged
    // TODO: Non-empty liked array
    // TODO: Non-empty saved array
    // TODO: All invalid inputs
    // TODO: Logged out account

    // try to create a post from a logged out account
    let badPost: any = await request
        .post('/p/')
        .send({ media: 'image', username: secondUser_username, liked: [], saved: [] })
        .expect(401)
        .then((response: any) => {
            expect(response.body.status).toBe(
                'Error: ' + secondUser_username + ' not authorized. You must log in to create a post!',
            );
        });
});

// GET '/:id'
it("[POSTS INDEX] Test 5: GET '/p/:id': Retrieve a single post (200 OK)", async () => {
    // TODO: retrieve a single post
    let getSinglePost: any = await request
        .get('/p/' + 'TODO')
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });
});

// PUT '/:id'
it("[POSTS INDEX] Test 6: PUT '/p/:id': Edit a post (200 OK)", async () => {
    // TODO: update different post information
    let editSinglePost: any = await request
        .put('/p/')
        .send({ TODO: 'TODO' })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });
});

// GET '/:id'
it("[POSTS INDEX] Test 6: GET '/p/:id': Retrieve a single post after editing (200 OK)", async () => {
    // TODO: retrieve a single post after editing
    let getSinglePost: any = await request
        .get('/p/' + 'TODO')
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });
});

// POST '/like/:id'
it("[POSTS INDEX] Test 7: POST '/p/like/:id': Add a post to 'liked' array (200 OK)", async () => {
    // TODO: add post to 'liked' array of user
    let likeSinglePost: any = await request
        .post('/p/like/' + 'TODO')
        .send({ TODO: 'TODO' })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });
});

// POST '/save/:id'
it("[POSTS INDEX] Test 8: POST '/p/save/:id': Add a post to 'saved' array (200 OK)", async () => {
    // TODO: add post to 'saved' array of user
    let saveSinglePost: any = await request
        .post('/p/save/' + 'TODO')
        .send({ TODO: 'TODO' })
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });
});

// DELETE '/:id'
it("[POSTS INDEX] Test 9: DELETE '/p/:id': Delete a single post (200 OK)", async () => {
    // TODO: delete a single post
    let deleteSinglePost: any = await request
        .delete('/p/' + 'TODO')
        .expect(200)
        .then((response) => {
            expect(response.body.status).toBe('success');
        });
});

// Delete tester users in database
it('Deleting 2 tester users...', async () => {
    // TODO: finish this...
    let delete_firstUser: any = await request
        .delete('/user/' + 'TODO')
        .expect(200)
        .then((response: any) => {
            expect(response.body.status).toBe('success');
        });
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
    await mongoose.connection.close();
});
