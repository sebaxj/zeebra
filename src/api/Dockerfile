# Building...
FROM node:18-alpine as builder

# Set working directory
WORKDIR /usr/app

# Copy dependencies for build
COPY package.json .
COPY ./src .
COPY ./tsconfig.json .
RUN npm cache clean --force && npm install

# Build the app
RUN npm run build

# Running...
FROM node:18-alpine

# Set working directory
WORKDIR /usr/app
COPY ./.env .
COPY ./keys .
COPY ./package.json .
COPY --from=builder /usr/app/package-lock.json .
RUN npm cache clean --force && npm ci --only=production

# Copy build directory from builder stage
COPY --from=builder /usr/app/build ./build

# Run
EXPOSE ${NODE_DOCKER_PORT}
CMD ["npm", "run", "start"]
