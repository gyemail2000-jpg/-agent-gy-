# ===== 前端镜像：多阶段构建 + nginx 托管 =====
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
# package-lock.json 不存在时回退使用 npm install
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8000

CMD ["nginx", "-g", "daemon off;"]
