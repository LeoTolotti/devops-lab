FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000

# docker-compose overrides this with `npm run dev` for hot reload
CMD ["npm", "start"]
