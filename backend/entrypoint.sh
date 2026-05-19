#!/bin/sh
set -e

echo ""
echo "⚡ AtomQuest Backend Starting..."
echo ""

# Wait for database to be ready
echo "  Waiting for database..."
sleep 3

# Push schema to database (creates all tables)
echo "  Pushing schema to database..."
npx prisma db push --accept-data-loss

# Regenerate Prisma client
echo "  Generating Prisma client..."
npx prisma generate

# Seed database (skip if already seeded)
echo "  Seeding database..."
npx prisma db seed 2>/dev/null || echo "  ⚠ Seed skipped (already seeded or error)"

echo ""
echo "  ✓ Database ready!"
echo ""

# Start the app
exec npx tsx src/index.ts
