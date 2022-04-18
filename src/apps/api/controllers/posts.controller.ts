/*
 * This file contains the functions for the 'index' endpoint.
 * These are used in 'index.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

//--------
// GET '/'
//--------
exports.base = (req, res) => {
	res.status(200).json({
		status: 'success',
		render: "Page Isn't Available",
	});
};
