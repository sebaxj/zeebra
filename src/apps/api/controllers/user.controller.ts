/*
 * This file contains the functions for the 'user' endpoint.
 * These are used in 'user.router.ts' for the corresponsing functions
 * to each CRUD request.
 */
exports.endpoint = (req, res) => {
    res.status(200).json({ message: 'You are in the Users Endpoint.' });
};

//--------
// POST '/'
//--------
exports.postUser = (req, res) => {
    res.status(200).json({ message: "POST '/'" });
};

//--------
// PUT '/'
//--------
exports.putUser = (req, res) => {
    res.status(200).json({ message: "PUT '/'" });
};

//--------
// GET '/id#'
//--------
exports.getUser = (req, res) => {
    res.status(200).json({ message: "GET '/id#'" });
};

//--------
// DELETE '/id#'
//--------
exports.deleteUser = (req, res) => {
    res.status(200).json({ message: "DELETE '/id#'" });
};

//--------
// GET '/all'
//--------
exports.getAllUsers = (req, res) => {
    res.status(200).json({ message: "GET '/all'" });
};

//--------
// DELETE '/all' [DANGEROUS]
//--------
exports.deleteAllUsers = (req, res) => {
    res.status(200).json({ message: "DELETE '/all'" });
};
