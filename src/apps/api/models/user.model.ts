/*
 * Mongoose User Model
 */

// import packages
const mongoose = require('mongoose');

const User = new mongoose.Schema(
    {
        username: { type: String, required: true },
        password: { type: String, required: true }, // TODO: hash and salt password
        email: { type: String, required: true },
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        location: { type: String, required: true },
        following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // TODO: is this an array of ObjectId's?
        followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        likedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
        savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    },
    { timestamps: true },
);

// export so can be imported by other files
module.exports = mongoose.model('users', User);
