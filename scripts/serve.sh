#!/usr/bin/env bash
PORT=${1:-8080}

# Terminate existing listener on target port
fuser -k "${PORT}/tcp" 2>/dev/null || lsof -ti tcp:"${PORT}" | xargs kill -9 2>/dev/null

echo "Starting local server at http://localhost:${PORT}/ ..."
python3 -m http.server "${PORT}" --bind 0.0.0.0
