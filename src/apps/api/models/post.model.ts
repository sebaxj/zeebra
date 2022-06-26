/*
 * Mongoose Post Model
 */

// import packages
const mongoose = require('mongoose');

const Post = new mongoose.Schema(
	{
		media: { type: String, required: true },
		username: { type: String, required: true },
		liked: { type: Array, required: false },
		saved: { type: Array, require: false },
	},
	{ timestamps: true },
);

// export so can be imported by other files
module.exports = mongoose.model('posts', Post);
