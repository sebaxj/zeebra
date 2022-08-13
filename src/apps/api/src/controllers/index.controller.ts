export {};
/*
 * This file contains the functions for the 'index' endpoint.
 * These are used in 'index.router.ts' for the corresponsing functions
 * to each CRUD request.
 */

//--------
// GET '/'
//--------
exports.base = (req: any, res: any) => {
    res.status(200).json({
        status: 'success',
        renderLoggedOut: ['Sign In', 'Log In'],
        renderLoggedIn: ['map', 'personal posts', 'friends posts', 'saved posts', 'recommended posts', 'location'],
    });
};

//--------
// GET '/filter/[QUERY_STRING]'
//--------
exports.filters = (req: any, res: any) => {
    res.status(200).json({
        status: 'success',
        filters: req.query.f,
    });
};
