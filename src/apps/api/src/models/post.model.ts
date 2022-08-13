/*
 * Mongoose Post Model
 */

// import packages
const mongoose = require('mongoose');

export const Post = new mongoose.Schema(
    {
        media: { type: String, required: true },
        username: { type: String, required: true },
        location: { type: String, required: false },
        audio: { type: String, required: false },
        tags: { type: Array, default: [] },
        tagged: { type: Array, default: [] },
        liked: { type: Array, default: [] },
        saved: { type: Array, default: [] },
    },
    { timestamps: true },
);

// export so can be imported by other files
module.exports = mongoose.model('posts', Post);
