FROM node:22-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install
COPY backend .
COPY data /app/data
RUN npx prisma generate && npm run build
EXPOSE 4000
CMD ["sh", "-c", "npx prisma db push && npm run seed && npm run start"]
