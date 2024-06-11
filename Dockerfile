# Building...
FROM node:18-alpine3.18 as builder

# Set working directory
WORKDIR /usr/src

# Copy web dependencies and source files
COPY src/web/package.json src/web/package-lock.json ./web/
COPY src/web ./web/

# Copy api dependencies and source files
COPY src/api/package.json src/api/package-lock.json ./api/
COPY src/api/src ./api/src/
COPY src/api/tsconfig.json ./api/

# Install dependencies and build Remix app
WORKDIR /usr/src/web
RUN npm ci
RUN npm run build

# Install dependencies for the Express server and build
WORKDIR /usr/src/api
RUN mv /usr/src/web/build ./src/frontend
RUN npm ci
RUN npm run build
RUN npm prune --production

# Production image
FROM node:18-alpine3.18

# Set working directory
WORKDIR /usr/app

# Copy Express server files from build stage
COPY --from=builder /usr/src/api/build ./build
COPY --from=builder /usr/src/api/src/frontend ./build/frontend
COPY --from=builder /usr/src/web/public ./public

COPY src/api/keys ./keys
COPY src/api/package.json src/api/package-lock.json .

# Install production dependencies
RUN npm ci --omit=dev

# Install dependencies for the Remix app
COPY --from=builder /usr/src/web/node_modules ./web_node_modules
RUN cp -rn ./web_node_modules/** ./node_modules/
RUN rm -rf ./web_node_modules

# Expose the port your Express server is running on
EXPOSE ${NODE_DOCKER_PORT}

# Start the server
CMD ["npm", "run", "start"]
