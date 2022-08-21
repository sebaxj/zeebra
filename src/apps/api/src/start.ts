import { app } from './app';

const PORT = (process.env.PORT as unknown as number) || 8080;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}.`);
});
