import app from './app.js';
import { Logger } from './utils/logger.js';

const PORT: string | number = process.env.NODE_DOCKER_PORT ?? 8080;
app.listen(PORT, () => {
  Logger.info(`Server is running on port ${PORT}.`);
});
