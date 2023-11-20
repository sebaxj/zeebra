import { app } from './app';
import { Logger } from './utils/logger';

const PORT: string | number = process.env.NODE_DOCKER_PORT ?? 8080;
app.listen(PORT, () => {
  Logger.info(`Server is running on port ${PORT}.`);
});
