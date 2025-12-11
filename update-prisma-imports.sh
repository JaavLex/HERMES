#!/bin/bash

# Update all route files to use shared Prisma instance

FILES=(
  "server/routes/personnel.ts"
  "server/routes/vehicles.ts"
  "server/routes/supplies.ts"
  "server/routes/trailers.ts"
  "server/routes/bookings.ts"
  "server/routes/trailerBookings.ts"
  "server/routes/calendar.ts"
  "server/routes/orders.ts"
  "server/routes/journal.ts"
  "server/routes/map.ts"
  "server/routes/routeGenerator.ts"
  "server/routes/convoys.ts"
  "server/routes/activityLog.ts"
  "server/routes/assets.ts"
  "server/routes/platoon.ts"
  "server/routes/chat.ts"
  "server/routes/auth.ts"
)

for file in "${FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "Updating $file..."
    # Remove the PrismaClient import line
    sed -i "/import { PrismaClient } from '@prisma\/client';/d" "$file"
    sed -i "/import { PrismaClient } from '@prisma\/client'/d" "$file"
    
    # Remove the prisma instantiation line
    sed -i "/^const prisma = new PrismaClient();$/d" "$file"
    
    # Add the new prisma import after the first import block
    if ! grep -q "import { prisma }" "$file"; then
      # Find the line with authenticateToken import (or activityLogger)
      if grep -q "import.*activityLogger" "$file"; then
        sed -i "/import.*activityLogger/a import { prisma } from '../utils/prisma.js';" "$file"
      elif grep -q "import.*authenticateToken" "$file"; then
        sed -i "/import.*authenticateToken/a import { prisma } from '../utils/prisma.js';" "$file"
      else
        # Add after the last import
        sed -i "/^import/a import { prisma } from '../utils/prisma.js';" "$file"
      fi
    fi
  fi
done

echo "All route files updated!"
