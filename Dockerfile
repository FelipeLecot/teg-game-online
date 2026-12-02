FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
# The lock file is generated on the developer platform; drop it so npm can
# resolve the Linux-specific Rollup binary inside the container.
RUN rm -f package-lock.json && npm install --no-audit --no-fund

COPY shared shared
COPY server server
COPY client client
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/shared shared
COPY --from=build /app/server server
COPY --from=build /app/client/package.json client/package.json
COPY --from=build /app/client/dist client/dist

EXPOSE 3001
CMD ["npm", "start"]
