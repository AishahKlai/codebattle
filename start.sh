#!/usr/bin/env bash
# Запуск CodeBattle на macOS / Linux:  ./start.sh
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js не найден: https://nodejs.org"; exit 1; }
command -v python3 >/dev/null || { echo "Python 3 не найден: https://python.org"; exit 1; }
command -v g++ >/dev/null || echo "⚠  g++ не найден — задания на C++ будут недоступны (sudo apt install g++ / xcode-select --install)"
command -v javac >/dev/null || echo "⚠  javac не найден — задания на Java будут недоступны (установите JDK 17+: https://adoptium.net)"
echo "Запускаю CodeBattle → http://localhost:3000  (Ctrl+C — остановить)"
( sleep 1; (command -v open >/dev/null && open http://localhost:3000) || (command -v xdg-open >/dev/null && xdg-open http://localhost:3000) ) >/dev/null 2>&1 &
node server/server.js
