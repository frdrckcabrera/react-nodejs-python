FROM node:22-alpine

WORKDIR /app
COPY package.json package.json
COPY package-lock.json package-lock.json
COPY tsconfig.base.json tsconfig.base.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci --workspace @sales-reporting/web

COPY apps/web apps/web
COPY packages/shared packages/shared

EXPOSE 5173
CMD ["npm", "run", "dev", "--workspace", "@sales-reporting/web", "--", "--host", "0.0.0.0"]
