/*
 * Mongoose User Model
 */

// import packages
const mongoose = require('mongoose');

const User = new mongoose.Schema(
    {
        username: { type: String, required: true },
    },
    { timestamps: true },
);

// export so can be imported by other files
module.exports = mongoose.model('users', User);
