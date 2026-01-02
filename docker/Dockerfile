FROM node:18-alpine

WORKDIR /app
RUN apk add --no-cache curl

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .

RUN chmod +x docker/entrypoint.sh

CMD ["sh", "./docker/entrypoint.sh"]
