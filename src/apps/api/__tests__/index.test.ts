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
let firstUser;
let secondUser;
it('Creating 2 users...', async () => {
	// create logged-in user
	firstUser = await request
		.post('/user/')
		.send({ username: 'indexTestUserLoggedIn' })
		.expect(200)
		.then((response) => {
			expect(response.body.status).toBe('success');
			expect(response.body.username).toBe('indexTestUserLoggedIn');
		});

	// create regualr user
	secondUser = await request
		.post('/user/')
		.send({ username: 'indexTestUserNormal' })
		.expect(200)
		.then((response) => {
			expect(response.body.status).toBe('success');
			expect(response.body.username).toBe('indexTestUserNormal');
		});
});

// GET '/'
it("[INDEX] Test 1: GET '/': Homepage", async () => {
	let getHomepage = await request
		.get('/')
		.expect(200)
		.then((response) => {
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

// GET '/filters/[QUERY_STRING]'
it("[INDEX] Test 2: GET '/f/[QUERY_STRING]': Filtered Homepage", async () => {
	// filters to test:
	const filter1 = 'music';
	let getHomepageWithFilters = await request
		.get('/f/?filter=' + filter1)
		.expect(200)
		.then((response) => {
			expect(response.body.filters).toBe(filter1);
		});

	const filter2 = 'cafe';
	getHomepageWithFilters = await request
		.get('/f/?filter=' + filter2)
		.expect(200)
		.then((response) => {
			expect(response.body.filters).toBe(filter2);
		});

	getHomepageWithFilters = await request
		.get('/f/?filter=' + filter1 + '&' + 'filter=' + filter2)
		.expect(200)
		.then((response) => {
			expect(response.body.filters).toStrictEqual(['music', 'cafe']);
		});
});

// Delete tester users in database
it('Deleting 2 tester users...', async () => {
	// TODO: Change this to only delete user by id
	let deleteAllUsers = await request.delete('/user/all').expect(200);
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterEach(async () => {
	await mongoose.connection.close();
});
