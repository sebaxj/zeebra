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
let imagePost: any;
let videoPost: any;

// POST '/'
it("[POSTS INDEX] Test 2: POST '/p/': Create a new Post", async () => {
	// create an invalid post from a logged in user account
	// TODO: send different post requests with different fields invalid and check that error checking works
	// TODO: check that user is logged

	// create a valid post from a logged in user account
	// TODO: send different post requests with different fields invalid and check that error checking works
	// TODO: check that user is logged
	let imagePost: any = await request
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
