# Build stage
FROM node:18-alpine as build
WORKDIR /app

# Build stage
FROM node:18-alpine as build
WORKDIR /app

# Copy frontend source code
COPY . .

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

# Setup and build
# Logic: Check if package.json is in current dir (frontend context) or in frontend/ (root context)
RUN if [ -f "package.json" ]; then \
      npm install && npm run build; \
    elif [ -d "frontend" ]; then \
      cd frontend && npm install && npm run build; \
    else \
      echo "Error: Could not find package.json or frontend directory" && exit 1; \
    fi

# Production stage
FROM nginx:alpine
# Try to copy from /app/dist (frontend context) or /app/frontend/dist (root context)
# Using a shell script to handle the conditional copy since COPY doesn't support conditionals directly
COPY --from=build /app /app_build
RUN if [ -d "/app_build/dist" ]; then \
      cp -r /app_build/dist/* /usr/share/nginx/html/ && \
      cp /app_build/nginx.conf /etc/nginx/conf.d/default.conf; \
    elif [ -d "/app_build/frontend/dist" ]; then \
      cp -r /app_build/frontend/dist/* /usr/share/nginx/html/ && \
      cp /app_build/frontend/nginx.conf /etc/nginx/conf.d/default.conf; \
    else \
      echo "Error: Could not find dist folder" && exit 1; \
    fi

EXPOSE $PORT
CMD sh -c "envsubst '\$PORT' < /etc/nginx/conf.d/default.conf > /etc/nginx/conf.d/default.conf.tmp && mv /etc/nginx/conf.d/default.conf.tmp /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"
