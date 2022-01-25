const supertest = require('supertest');
const mongoose = require('mongoose');
const app = require('../app.ts');

const request = supertest(app);

// Tests
it('Testing to see if Jest works', () => {
  expect(1).toBe(1);
});
