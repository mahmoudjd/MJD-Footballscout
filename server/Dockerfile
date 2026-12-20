FROM node:24-alpine

RUN apk add --no-cache ca-certificates

RUN mkdir -p /opt/app

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm install

COPY src/ ./src

ARG INCLUDE_TRANSFERMARKT=players
RUN if [ "$INCLUDE_TRANSFERMARKT" = "true" ]; then npm run transfermarkt:sync && npm run performance:sync; \
    elif [ "$INCLUDE_TRANSFERMARKT" = "players" ]; then npm run transfermarkt:sync || echo "Retrying player catalogue download at runtime"; fi
RUN if [ "$INCLUDE_TRANSFERMARKT" = "true" ]; then npm run websites:sync || echo "Continuing without optional website data"; fi

RUN npm run build

EXPOSE 8080

CMD [ "npm", "start" ]
