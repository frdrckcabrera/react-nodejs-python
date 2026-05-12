FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package.json
COPY package-lock.json package-lock.json
COPY tsconfig.base.json tsconfig.base.json
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json

FROM base AS deps
RUN npm ci --workspace @sales-reporting/api --audit=false

FROM base AS prod-deps
RUN npm ci --workspace @sales-reporting/api --omit=dev --audit=false

FROM deps AS build
COPY apps/api apps/api
COPY packages/shared packages/shared
RUN npm run build --workspace @sales-reporting/api

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package.json
COPY package-lock.json package-lock.json
COPY apps/api/package.json apps/api/package.json
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/apps/api/node_modules apps/api/node_modules
COPY --from=build /app/apps/api/dist apps/api/dist
EXPOSE 3000
CMD ["npm", "run", "start", "--workspace", "@sales-reporting/api"]
