# HERMES - Heroku Deployment Guide

## 🚀 Quick Deploy to Heroku

### Prerequisites

- Heroku account (free tier available)
- Heroku CLI installed
- Git repository set up

### One-Click Deploy

[![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/JaavLex/MILLog-Manager)

---

## 📋 Manual Deployment Steps

### 1. Initial Setup

```bash
# Login to Heroku
heroku login

# Create Heroku app
heroku create your-app-name

# Or if app exists
heroku git:remote -a your-app-name
```

### 2. Add PostgreSQL Database

```bash
# Add Heroku Postgres (Essential 0 plan - $5/month)
heroku addons:create heroku-postgresql:essential-0

# Verify database is added
heroku addons
heroku config:get DATABASE_URL
```

### 3. Configure Environment Variables

```bash
# Generate and set JWT secret (already generated for you)
heroku config:set JWT_SECRET="Q115UgoO815omnohqEQBw6bRl4iWifo2xnrWqdGZu3Wpk3DtNWEAH5iI6esbEBRDewFI8v0HBYHTdyi9lbX+uA=="

# Set Node environment
heroku config:set NODE_ENV=production

# Set CORS origins (replace with your Heroku app URL)
heroku config:set FRONTEND_URL=https://your-app-name.herokuapp.com
heroku config:set ALLOWED_ORIGINS=https://your-app-name.herokuapp.com

# Optional: Rate limiting configuration
heroku config:set RATE_LIMIT_WINDOW_MS=900000
heroku config:set RATE_LIMIT_MAX_REQUESTS=100
heroku config:set AUTH_RATE_LIMIT_WINDOW_MS=900000
heroku config:set AUTH_RATE_LIMIT_MAX_REQUESTS=5

# View all config
heroku config
```

### 4. Deploy Application

```bash
# Commit all changes
git add .
git commit -m "Configure for Heroku deployment"

# Push to Heroku
git push heroku main

# If pushing from different branch
git push heroku your-branch:main
```

### 5. Run Database Migration

```bash
# Migrations run automatically via Procfile release phase
# But you can run manually if needed:
heroku run npx prisma migrate deploy

# Generate Prisma Client
heroku run npx prisma generate

# Optional: Seed demo data
heroku run npm run db:seed
```

### 6. Scale and Monitor

```bash
# Ensure web dyno is running
heroku ps:scale web=1

# Check application status
heroku ps

# View logs
heroku logs --tail

# Open application
heroku open
```

---

## 🔄 Automated Backups with Heroku Scheduler

### 1. Add Scheduler Addon

```bash
# Add Heroku Scheduler
heroku addons:create scheduler:standard

# Open scheduler dashboard
heroku addons:open scheduler
```

### 2. Configure Backup Job

In the Heroku Scheduler dashboard:

1. Click "Create job"
2. **Schedule**: Daily at 2:00 AM (or your preferred time)
3. **Command**: `bash scripts/heroku-backup.sh`
4. Click "Save"

### 3. Manual Backup

```bash
# Create immediate backup
heroku pg:backups:capture

# List all backups
heroku pg:backups

# Download backup
heroku pg:backups:download

# Restore from backup (CAUTION: overwrites database)
heroku pg:backups:restore b001 DATABASE_URL
```

### 4. Automatic Backups (Recommended)

Heroku Postgres plans include automatic daily backups:

```bash
# Check backup schedule
heroku pg:backups:schedules

# Schedule automatic daily backups (if not already enabled)
heroku pg:backups:schedule DATABASE_URL --at '02:00 America/Los_Angeles'

# Retain backups for specific period
heroku pg:backups:schedules --app your-app-name
```

---

## 📊 Monitoring & Logging

### 1. Add Logging Addon (Optional)

```bash
# Add Papertrail for better log management
heroku addons:create papertrail:choklad

# View Papertrail dashboard
heroku addons:open papertrail
```

### 2. View Application Logs

```bash
# Real-time logs
heroku logs --tail

# Filter by dyno type
heroku logs --dyno web --tail

# Last 1000 lines
heroku logs -n 1000

# Search logs
heroku logs --tail | grep ERROR
```

### 3. Application Metrics

```bash
# View metrics in dashboard
heroku open metrics

# Or via CLI (requires metrics addon)
heroku metrics
```

---

## 🔐 Security Configuration

### 1. Enable SSL/HTTPS

Heroku automatically provides SSL for `.herokuapp.com` domains.

For custom domains:

```bash
# Add custom domain
heroku domains:add www.your-domain.com

# Enable Automated Certificate Management (ACM)
heroku certs:auto:enable

# Verify SSL status
heroku certs
```

### 2. Secure Configuration

```bash
# Ensure all sensitive data is in config vars
heroku config

# Never commit secrets to Git
# They're already in .gitignore

# Rotate JWT secret periodically
heroku config:set JWT_SECRET="$(openssl rand -base64 64)"
```

### 3. Database Security

```bash
# Enable SSL for database connections (automatic with Heroku Postgres)
heroku pg:info

# Check database credentials
heroku pg:credentials:url
```

---

## 🚀 Continuous Deployment (GitHub Integration)

### 1. Connect GitHub Repository

Via Heroku Dashboard:

1. Go to https://dashboard.heroku.com/apps/your-app-name/deploy/github
2. Connect GitHub account
3. Search for repository: `JaavLex/MILLog-Manager`
4. Click "Connect"

### 2. Enable Automatic Deploys

1. Choose branch: `main`
2. ✅ Check "Wait for CI to pass before deploy" (if you have CI)
3. Click "Enable Automatic Deploys"

Now every push to `main` automatically deploys!

### 3. Manual Deploy from Dashboard

1. Go to "Manual deploy" section
2. Select branch
3. Click "Deploy Branch"

---

## 📦 Heroku Configuration Files

The following files are configured for Heroku:

### `Procfile`

Defines dyno commands:

```
web: node --loader tsx server/index.ts
release: npx prisma migrate deploy
```

### `app.json`

App metadata and addons configuration for one-click deploy.

### `package.json`

Heroku uses these scripts:

- `build`: Compiles TypeScript and builds frontend
- `db:migrate`: Runs Prisma migrations
- `server:prod`: Starts production server

---

## 💰 Cost Estimation

### Recommended Setup:

- **Heroku Postgres Mini**: $5/month
- **Heroku Scheduler**: Free
- **Basic Dyno**: $7/month (or free Eco dyno)
- **Papertrail Logs**: Free tier

**Total**: ~$12/month for production-ready setup

### Free Tier Option:

- **Eco Dyno**: Free (sleeps after 30 min inactivity)
- **Heroku Postgres Hobby Dev**: Free (10k rows, 20 connections)
- **Heroku Scheduler**: Free

**Total**: $0/month for testing/demo

---

## 🔧 Troubleshooting

### Application Won't Start

```bash
# Check logs
heroku logs --tail

# Check dyno status
heroku ps

# Restart dynos
heroku restart
```

### Database Connection Issues

```bash
# Verify DATABASE_URL is set
heroku config:get DATABASE_URL

# Check database status
heroku pg:info

# Reset database (CAUTION: deletes all data)
heroku pg:reset DATABASE_URL
heroku run npx prisma migrate deploy
```

### Build Failures

```bash
# Check build logs
heroku builds

# Clear build cache
heroku plugins:install heroku-builds
heroku builds:cache:purge

# Rebuild
git commit --allow-empty -m "Rebuild"
git push heroku main
```

### Migration Issues

```bash
# Check migration status
heroku run npx prisma migrate status

# Force migration
heroku run npx prisma migrate deploy --force

# Generate Prisma client
heroku run npx prisma generate
```

---

## 🎯 Post-Deployment Checklist

- [ ] Application accessible via Heroku URL
- [ ] Database connected and migrations applied
- [ ] Demo account works (or removed for production)
- [ ] Environment variables properly set
- [ ] JWT_SECRET is strong and unique
- [ ] CORS configured for your domain
- [ ] Automated backups scheduled
- [ ] Logs are being collected
- [ ] SSL certificate active
- [ ] Health check endpoint working: `https://your-app.herokuapp.com/api/health`
- [ ] Rate limiting active
- [ ] Application monitoring configured

---

## 📱 Managing Your Heroku App

### Update Application

```bash
# Make changes locally
git add .
git commit -m "Update feature"
git push heroku main

# Changes deploy automatically
```

### Scale Application

```bash
# Scale up for more performance
heroku ps:scale web=2

# Scale down to save costs
heroku ps:scale web=1
```

### Database Maintenance

```bash
# Database statistics
heroku pg:info

# Active connections
heroku pg:ps

# Kill long-running queries
heroku pg:kill <pid>

# Vacuum database
heroku pg:psql
VACUUM ANALYZE;
\q
```

---

## 🆘 Support & Resources

- **Heroku Documentation**: https://devcenter.heroku.com/
- **Heroku Postgres**: https://devcenter.heroku.com/articles/heroku-postgresql
- **Heroku Scheduler**: https://devcenter.heroku.com/articles/scheduler
- **Application Dashboard**: https://dashboard.heroku.com/apps/your-app-name

---

## 🔄 Migration from Other Platforms

### From Docker/VM to Heroku

1. Ensure `Procfile` is configured
2. Convert environment variables to Heroku config
3. Replace SQLite with PostgreSQL
4. Update backup strategy to use Heroku backups
5. Deploy and test

### From Heroku to Self-Hosted

If you need to migrate off Heroku:

1. Use existing `DEPLOYMENT.md` guide
2. Export database: `heroku pg:backups:download`
3. Import to your PostgreSQL: `psql -U username -d database < latest.dump`
4. Deploy using Docker or PM2 from `DEPLOYMENT.md`

---

## 📞 Quick Commands Reference

```bash
# Deployment
heroku create app-name                    # Create app
git push heroku main                      # Deploy
heroku open                               # Open app

# Configuration
heroku config                             # List all config
heroku config:set KEY=VALUE              # Set config var
heroku config:unset KEY                  # Remove config var

# Database
heroku pg:info                           # Database info
heroku pg:backups                        # List backups
heroku pg:backups:capture                # Create backup
heroku run npx prisma migrate deploy     # Run migrations

# Monitoring
heroku logs --tail                       # Stream logs
heroku ps                                # Check dynos
heroku restart                           # Restart app

# Addons
heroku addons                            # List addons
heroku addons:create addon-name          # Add addon
heroku addons:open addon-name            # Open addon dashboard
```

---

**🎉 Your HERMES application is now ready for Heroku!**

**Generated JWT Secret**: `Q115UgoO815omnohqEQBw6bRl4iWifo2xnrWqdGZu3Wpk3DtNWEAH5iI6esbEBRDewFI8v0HBYHTdyi9lbX+uA==`

**Next Steps**:

1. Run: `heroku create your-app-name`
2. Set JWT_SECRET: `heroku config:set JWT_SECRET="Q115UgoO815omnohqEQBw6bRl4iWifo2xnrWqdGZu3Wpk3DtNWEAH5iI6esbEBRDewFI8v0HBYHTdyi9lbX+uA=="`
3. Deploy: `git push heroku main`
4. Setup backups via Heroku Scheduler

---

_Last Updated: December 11, 2025_
