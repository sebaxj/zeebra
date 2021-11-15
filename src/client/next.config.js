/** @type {import('next').NextConfig} */
//module.exports = {
//  reactStrictMode: true,
//}
const withTM = require("next-transpile-modules")(["../components"]);
module.exports = withTM();
