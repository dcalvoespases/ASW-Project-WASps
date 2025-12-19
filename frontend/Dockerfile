# Build stage
FROM node:18-alpine as build
WORKDIR /app

# Copy necessary directories from root
COPY scripts ./scripts
COPY dev ./dev

# Setup frontend
COPY frontend/package*.json ./frontend/
WORKDIR /app/frontend
RUN npm install

# Copy frontend source code
COPY frontend/ .

# Build the application
# This will run "npm run gen:mock-users" which accesses ../scripts and ../dev
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/frontend/dist /usr/share/nginx/html
COPY --from=build /app/frontend/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
