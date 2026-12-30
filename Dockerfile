# Image dev PanenBridge: satu container buat web (5173) dan API (8787), bukan image production.
FROM node:22-bookworm-slim

WORKDIR /app

# Copy manifest dulu biar layer npm ci ke-cache selama dependency nggak berubah.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173 8787

CMD ["npm", "run", "dev"]
