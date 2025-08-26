# Base image from your internal registry
FROM devopsartifact.jio.com/subscription_engine__dcr/subscription_base:20.11.1-alpine-clean

WORKDIR /app

# Copy npm configs and package.json first (for caching)
ADD .npmrc package.json /app/

# Configure internal npm registry
RUN npm config set registry "https://devopsartifact.jio.com/artifactory/npm/"
RUN npm config set strict-ssl false

# Install dependencies
RUN npm install

# Copy the rest of the source code
ADD . /app/

# Install Chromium and required libs for Puppeteer
RUN apk add --no-cache chromium nss freetype harfbuzz ttf-freefont

# Tell Puppeteer to use system Chromium
ENV CHROME_PATH=/usr/bin/chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true

# Default command
CMD ["node", "index.js"]
