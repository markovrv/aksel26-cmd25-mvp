#!/bin/sh
set -e

# Директории storage создаются от root, чтобы bind-mount с хоста работал
for dir in /app/storage/uploads /app/storage/jobs; do
  mkdir -p "$dir"
  chown node:node "$dir"
done

cd /app/server

if [ ! -f /app/data/doktur.db ]; then
  echo "Initializing database..."
  su-exec node npm run init-db
  echo "Seeding demo data..."
  su-exec node npm run seed
fi

echo "Starting server..."
exec su-exec node node src/index.js
