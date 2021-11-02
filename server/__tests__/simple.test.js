const app = require("../app.js");
const supertest = require("supertest");
const request = supertest(app);

// Tests
it("Testing to see if Jest works", () => {
  expect(1).toBe(1);
});