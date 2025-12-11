# Heroku Configuration
web: node --loader tsx server/index.ts

# Release phase (runs migrations before deployment)
release: npx prisma migrate deploy
