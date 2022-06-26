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

// Create two users in the databse to use as test cases
// variables to store user constants
let firstUser_loggedIn: any;
const firstUser_username: string = 'validUsername1';
let firstUser_email: string = 'firstUser@empire.com';
let secondUser: any;
const secondUser_username: string = 'validUsername1';
const secondUser_email: string = 'secondUser@empire.com';
it('Creating 2 users...', async () => {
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
it("[POSTS INDEX] Test 1: GET '/p/': No Page Available", async () => {
	let response: any = await request.get('/p/');

	expect(response.status).toBe(200);
	expect(response.body.status).toBe('success');
	expect(response.body.render).toBe('No Page Found');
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
it("[POSTS INDEX] Test 2: POST '/p/': Create a valid new IMAGE Post", async () => {
	// create a valid post from a logged in user account
	// TODO: check that user is logged
	// image without audio or location
	imagePost_noAudio_noLoc = await request
		.post('/p/')
		.send({ media: 'image', username: firstUser_username })
		.expect(200)
		.then((response: any) => {
			expect(response.body.status).toBe('success');
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
			expect(response.body.location).toBe('');
			expect(response.body.audio).toBe('');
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
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
			expect(response.body.location).toBe('');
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
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
			expect(response.body.location).toBe(locationName);
			expect(response.body.audio).toBe('');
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
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
			expect(response.body.location).toBe(locationName);
			expect(response.body.audio).toBe(songName);
			expect(response.body.tags).toStrictEqual([]);
			expect(response.body.tagged).toStrictEqual([]);
			expect(response.body.liked).toStrictEqual([]);
			expect(response.body.saved).toStrictEqual([]);
		});

	// image with tags but no tagged

	// image with tagged but no tags

	// image with tags and tagged
});

it("[POSTS INDEX] Test 3: POST '/p/': Create a valid new VIDEO Post", async () => {
	// create a valid post from a logged in user account
	// TODO: check that user is logged
	// video without audio or location
	videoPost_noAudio_noLoc = await request
		.post('/p/')
		.send({ media: 'image', username: firstUser_username, liked: [], saved: [] })
		.expect(200)
		.then((response: any) => {
			expect(response.body.status).toBe('success');
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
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
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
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
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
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
			expect(response.body.media).toBe('image');
			expect(response.body.username).toBe(firstUser_username);
			expect(response.body.liked).toStrictEqual([]);
			expect(response.body.saved).toStrictEqual([]);
		});
});

// POST '/'
it("[POSTS INDEX] Test 4: POST '/p/': Create an invalid new Post", async () => {
	// create an invalid post from a logged in user account
	// TODO: send different post requests with different fields invalid and check that error checking works
	// TODO: check that user is logged
	// 1. invalid username
	// 2. invalid username
	// 3. invalid location
	// 4. invalid audio
	// 5. invalid tags
	// 6. invalid tagged
	// 7. Non-empty liked array
	// 8. Non-empty saved array
	// 9. All invalid inputs
	// 10. Logged out account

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

// GET '/'
it("[POSTS INDEX] Test 1: GET '/p/': No Page Available", async () => {
	let response: any = await request.get('/p/');

	expect(response.status).toBe(200);
	expect(response.body.status).toBe('success');
	expect(response.body.render).toBe('No Page Found');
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
