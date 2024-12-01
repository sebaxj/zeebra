# Building...
FROM node:22-alpine3.18 as builder

# Set working directory
WORKDIR /usr/app

# Copy dependencies for build
COPY package.json package-lock.json .
COPY ./src ./src
COPY ./tsconfig.json .
RUN npm ci

# Build the app
RUN npm run build

# Running...
FROM node:22-alpine3.18

# Set working directory
WORKDIR /usr/app
COPY ./keys ./keys
COPY ./package.json .
COPY package.json package-lock.json .
RUN npm ci --omit=dev

# Copy build directory from builder stage
COPY --from=builder /usr/app/build ./build

# Run
EXPOSE ${NODE_DOCKER_PORT}
CMD ["npm", "run", "start"]
