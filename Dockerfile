# Use official lightweight Node.js image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files first (for caching)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy project source
COPY . .

# Install Chromium and required libs for Puppeteer
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ttf-freefont \
    bash \
    curl \
    && rm -rf /var/cache/apk/*

# Tell Puppeteer to use system Chromium
ENV CHROME_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true

# Expose port if needed (uncomment if your app serves HTTP)
# EXPOSE 3000

# Default command
CMD ["node", "index.js"]
