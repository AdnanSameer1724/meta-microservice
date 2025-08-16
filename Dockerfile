# Use official Node.js LTS image
FROM node:20-slim

# Set working directory
WORKDIR /usr/src/app

# Copy package files first for better caching
COPY package*.json ./

# Install dependencies (only production)
RUN npm ci --only=production

# Copy the rest of the source code
COPY . .

# Expose port for Cloud Run
ENV PORT=8080
EXPOSE 8080

# Start the app
CMD ["npm", "start"]
