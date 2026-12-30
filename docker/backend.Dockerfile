FROM node:20-alpine

# Cài đặt openssl cho Prisma Engine và wget cho Docker healthcheck
RUN apk add --no-cache openssl wget

WORKDIR /app

# Cài đặt dependencies & generate Prisma Client trước để tối ưu Docker layer cache
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --omit=dev && npx prisma generate

# Sao chép mã nguồn Backend
COPY src ./src

# Giá trị mặc định an toàn nếu chạy trên máy mới chưa tạo backend/.env
# (Nếu có backend/.env thì env_file trong docker-compose.yml sẽ tự động ghi đè)
ENV NODE_ENV=production \
    PORT=5000 \
    JWT_SECRET=staywithus_docker_default_jwt_secret_2026 \
    JWT_EXPIRES_IN=7d \
    OTP_EXPIRES_MINUTES=10

EXPOSE 5000

CMD ["node", "src/app.js"]
