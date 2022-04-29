// import packages
const supertest = require('supertest');
const mongoose = require('mongoose');

// instance of expresss app
const app = require('../app.ts');
const request = supertest(app);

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
it("[USER] Test 1: GET '/': No Page Found", async () => {
	let getHomepage = await request
		.get('/')
		.expect(404)
		.then((response) => {
			expect(response.body.message).toBe('No Page Found');
		});
});

// Create two users in the database
let firstUser;
let secondUser;
// POST '/'
it("[USER] Test 1: POST '/': Create a new user", async () => {
	// create first valid user
	const firstUser_username: string = 'validUsername1';
	const firstUser_email: string = 'firstUser@empire.com';
	firstUser = await request
		.post('/user/')
		.send({ username: firstUser_username, email: firstUser_email })
		.expect(200)
		.then((response) => {
			expect(response.body.status).toBe('success');
			expect(response.body.username).toBe(firstUser_username);
		});

	// create second valid user
	const secondUser_username: string = 'validUsername1';
	const secondUser_email: string = 'secondUser@empire.com';
	secondUser = await request
		.post('/user/')
		.send({ username: secondUser_username, email: secondUser_email })
		.expect(200)
		.then((response) => {
			expect(response.body.status).toBe('success');
			expect(response.body.username).toBe(secondUser_username);
		});

	// attempt to create a user with a DUPLICATE USERNAME (secondUser)
	const thirdUser_invalid_email: string = 'thirdUser@empire.com';
	let thirdUser_invalid = await request
		.post('/user/')
		.send({ username: secondUser_email, email: thirdUser_invalid_email })
		.expect(400)
		.then((response) => {
			expect(response.body.status).toBe('Error: ' + secondUser_username + ' already exists!');
		});

	// attempt to create a user with a DUPLICATE EMAIL
	const fourthUser_invalid_username: string = 'validUsername3';
	let fourthUser_invalid = await request
		.post('/user/')
		.send({ username: fourthUser_invalid_username, email: secondUser_email })
		.expect(400)
		.then((response) => {
			expect(response.body.status).toBe('Error: ' + secondUser_email + ' already exists!');
		});

	// attempt to create a user with a DUPLICATE USERNAME and a DUPLICATE EMAIL
	let fifthUser_invalid = await request
		.post('/user/')
		.send({ username: secondUser_username, email: secondUser_email })
		.expect(400)
		.then((response) => {
			expect(response.body.status).toStrictEqual(
				'Error: ' + secondUser_username + ' or ' + secondUser_email + ' already exists!',
			);
		});
});

// GET '/:username'
it("[USER] Test 2: GET '/:username': Get a user", async () => {});

// PUT '/:username?[QUERY_STRING]'
it("[USER] Test 3: PUT '/:username?[QUERY_STRING]': Update a user", async () => {});

// GET '/:username'
it("[USER] Test 4: GET '/:username': Get an updated user", async () => {});

// DELETE '/:username'
it("[USER] Test 5: DELETE '/:username': Delete a user", async () => {});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
	await mongoose.connection.close();
});
