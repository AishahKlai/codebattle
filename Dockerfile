# Образ для публикации в интернете (Render, Railway, любой VPS).
# Внутри уже есть всё для проверки решений: Node.js, Python 3, g++ и JDK.
FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 g++ openjdk-17-jdk-headless \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
# запускаем не от root — так безопаснее для песочницы
RUN useradd -m battle && mkdir -p data && chown -R battle /app
USER battle
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server/server.js"]
