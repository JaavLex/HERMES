#!/bin/bash
# Quick Heroku Setup Script

set -e

echo "🚀 HERMES - Heroku Deployment Setup"
echo "===================================="
echo ""

# Check if Heroku CLI is installed
if ! command -v heroku &> /dev/null; then
    echo "❌ Heroku CLI not found. Please install it first:"
    echo "   https://devcenter.heroku.com/articles/heroku-cli"
    exit 1
fi

echo "✅ Heroku CLI found"
echo ""

# Login check
echo "Checking Heroku login status..."
if ! heroku auth:whoami &> /dev/null; then
    echo "Please login to Heroku:"
    heroku login
fi

echo "✅ Logged in to Heroku"
echo ""

# Get app name
read -p "Enter your Heroku app name (or press Enter to create new): " APP_NAME

if [ -z "$APP_NAME" ]; then
    read -p "Choose a name for your new app: " APP_NAME
    echo "Creating Heroku app: $APP_NAME"
    heroku create "$APP_NAME"
else
    echo "Using existing app: $APP_NAME"
    heroku git:remote -a "$APP_NAME"
fi

echo ""
echo "📦 Adding PostgreSQL database..."
if heroku addons:info -a "$APP_NAME" DATABASE 2>/dev/null; then
    echo "✅ PostgreSQL already added"
else
    heroku addons:create heroku-postgresql:essential-0 -a "$APP_NAME"
    echo "✅ PostgreSQL added (Essential 0 - $5/month)"
fi

echo ""
echo "⏰ Adding Scheduler for backups..."
if heroku addons:info -a "$APP_NAME" SCHEDULER 2>/dev/null; then
    echo "✅ Scheduler already added"
else
    heroku addons:create scheduler:standard -a "$APP_NAME"
    echo "✅ Scheduler added"
fi

echo ""
echo "📝 Adding Papertrail for logging..."
if heroku addons:info -a "$APP_NAME" LOGGING 2>/dev/null; then
    echo "✅ Papertrail already added"
else
    heroku addons:create papertrail:choklad -a "$APP_NAME" || echo "⚠️  Papertrail skipped (optional)"
fi

echo ""
echo "🔐 Setting environment variables..."

# Read JWT secret from generated file or generate new one
if [ -f ".jwt_secret_generated.txt" ]; then
    JWT_SECRET=$(cat .jwt_secret_generated.txt)
    echo "Using generated JWT secret from .jwt_secret_generated.txt"
else
    echo "Generating new JWT secret..."
    JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
    echo "$JWT_SECRET" > .jwt_secret_generated.txt
fi

heroku config:set NODE_ENV=production -a "$APP_NAME"
heroku config:set JWT_SECRET="$JWT_SECRET" -a "$APP_NAME"
heroku config:set FRONTEND_URL="https://$APP_NAME.herokuapp.com" -a "$APP_NAME"
heroku config:set ALLOWED_ORIGINS="https://$APP_NAME.herokuapp.com" -a "$APP_NAME"

echo "✅ Environment variables set"

echo ""
echo "📊 Current configuration:"
heroku config -a "$APP_NAME"

echo ""
echo "🚀 Ready to deploy!"
echo ""
echo "Next steps:"
echo "1. Commit your changes: git add . && git commit -m 'Configure for Heroku'"
echo "2. Deploy to Heroku: git push heroku main"
echo "3. Open your app: heroku open -a $APP_NAME"
echo ""
echo "📖 For detailed instructions, see HEROKU_DEPLOYMENT.md"
echo ""
echo "⏰ Don't forget to setup backup schedule:"
echo "   heroku addons:open scheduler -a $APP_NAME"
echo "   Add job: bash scripts/heroku-backup.sh (Daily at 2:00 AM)"
echo ""
echo "✅ Setup complete!"
