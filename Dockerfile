FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY . .
RUN npm run build
RUN npm prune --prefix backend --omit=dev --ignore-scripts --no-audit --no-fund
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/backend backend
COPY --from=build /app/frontend/dist frontend/dist
COPY package.json .
ENV NODE_ENV=production
USER node
EXPOSE 5001
HEALTHCHECK --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5001)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","backend/server.js"]
