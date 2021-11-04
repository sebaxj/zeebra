const app = require("../app.js");
const supertest = require("supertest");
const request = supertest(app);
const mongoose = require("mongoose");

// Connect to Mongoose
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_CONN_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
});

// Tests
it("Testing to see if Jest works", () => {
  expect(1).toBe(1);
});

// Disconnect Mongoose - allows Jest to exit successfully.
// Because it is "awaiting" the mongoose.connect() call still
afterAll(async () => {
  await mongoose.connection.close();
});
