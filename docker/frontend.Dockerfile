# ============================================
# STAGE 1: Build giao diện React + Vite
# ============================================
FROM node:20-alpine AS build

WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ .

# Mặc định gọi /api qua Nginx reverse proxy cùng domain (không lo lỗi CORS)
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# ============================================
# STAGE 2: Phục vụ Web tĩnh & Reverse Proxy bằng Nginx
# ============================================
FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
