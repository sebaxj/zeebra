const app = require('./app.ts');
// TODO: change this to use:
// import * as app from './app';

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}.`);
});
