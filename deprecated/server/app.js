require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");

const app = express();
var routes = require("./routes/routes.js");

// tell Express to make './public' accessible to the public
app.use(express.static("public"));

// include static files to load html landing page
app.use(
  "./public/stylesheets",
  express.static(__dirname + "./public/stylesheets")
);

// connect server to database
mongoose
  .connect(process.env.MONGO_CONN_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    // check for successful connection to db
    console.log("Database connected:", process.env.MONGO_CONN_URL);
  })
  .catch((err) => {
    console.log("Cannot connect to the database!", err);
    process.exit();
  });

// Routes
app.get("/", routes);

// Make exportable so can be seen by other files
module.exports = app;
