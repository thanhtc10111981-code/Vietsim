# Stage 1: Build the Next.js application
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies first
COPY package.json ./
RUN npm install

# Copy configuration files
COPY package.json postcss.config.mjs next.config.js tsconfig.json ./

# Copy pristine code structures and static assets
COPY src ./src
COPY public ./public

# Set production environment and build
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN npm run build

# Stage 2: Production runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Create a system user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy build artifacts and configuration
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.js ./next.config.js
COPY --from=builder /app/public ./public
COPY --from=builder /app/src/db ./src/db

# Copy node_modules and built .next folder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next

# Change ownership to secure user
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

# Run the app
CMD ["npm", "run", "start"]
