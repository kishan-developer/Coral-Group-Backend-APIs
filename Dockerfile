FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 2000
ENV PORT=2000
ENV CHOKIDAR_USEPOLLING=true

CMD ["npm", "run", "dev"]
