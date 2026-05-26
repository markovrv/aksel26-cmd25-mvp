#!/bin/sh
set -e

cd /app/server

if [ ! -f /app/data/doktur.db ]; then
  echo "Initializing database..."
  npm run init-db
  echo "Seeding demo data..."
  npm run seed
fi

echo "Starting server..."
exec node src/index.js
