import { app } from './app';

const PORT = process.env.PORT !== undefined || 8080;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}.`);
});
