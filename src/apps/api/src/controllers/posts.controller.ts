export {};
/*
 * This file contains the functions for the 'post' endpoint.
 * These are used in 'post.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

//--------
// GET '/'
//--------
exports.base = (req: any, res: any) => {
    res.status(200).json({
        status: 'success',
        render: "Page Isn't Available",
    });
};
