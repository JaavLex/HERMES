# Heroku Configuration
web: node dist-server/server/index.js

# Release phase (runs migrations before deployment)
release: npx prisma migrate deploy
