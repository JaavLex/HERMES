# HERMES - Production Deployment Checklist

## ✅ Pre-Deployment Checklist

### Security

- [ ] JWT_SECRET generated and set (64+ characters)
- [ ] All environment variables configured
- [ ] CORS origins properly configured
- [ ] Rate limiting enabled
- [ ] Helmet.js security headers active
- [ ] PostgreSQL user has strong password
- [ ] SSL/TLS certificates configured (or Heroku automatic SSL)
- [ ] No secrets committed to Git
- [ ] `.env` files in `.gitignore`
- [ ] Security headers tested

### Database

- [ ] PostgreSQL configured
- [ ] Database migrations applied
- [ ] Prisma Client generated
- [ ] Database backups scheduled
- [ ] Connection pooling configured
- [ ] Database indexes optimized
- [ ] Test queries performing well

### Application

- [ ] All tests passing
- [ ] Build succeeds without errors
- [ ] TypeScript compilation clean
- [ ] No console errors in production build
- [ ] Frontend routing works correctly
- [ ] API endpoints tested
- [ ] Error handling implemented
- [ ] Logging configured

### Monitoring

- [ ] Health check endpoint working
- [ ] Logs being collected
- [ ] Error tracking configured (e.g., Sentry)
- [ ] Application metrics available
- [ ] Uptime monitoring setup
- [ ] Alert rules configured

### Performance

- [ ] Response compression enabled
- [ ] Static assets optimized
- [ ] Database queries optimized
- [ ] API response times acceptable (<200ms)
- [ ] Frontend load time acceptable (<3s)
- [ ] Rate limiting tested

### Infrastructure

- [ ] Heroku app created
- [ ] PostgreSQL addon added
- [ ] Scheduler addon configured
- [ ] Custom domain configured (if applicable)
- [ ] DNS records updated (if applicable)
- [ ] Backup strategy verified

---

## 🚀 Heroku Deployment Steps

### 1. Initial Setup

```bash
# Login to Heroku
heroku login

# Create app
heroku create your-app-name

# Add PostgreSQL
heroku addons:create heroku-postgresql:essential-0

# Add Scheduler for backups
heroku addons:create scheduler:standard

# Add logging (optional)
heroku addons:create papertrail:choklad
```

### 2. Configure Environment

```bash
# Set JWT secret (IMPORTANT - use the generated one)
heroku config:set JWT_SECRET="Q115UgoO815omnohqEQBw6bRl4iWifo2xnrWqdGZu3Wpk3DtNWEAH5iI6esbEBRDewFI8v0HBYHTdyi9lbX+uA=="

# Set Node environment
heroku config:set NODE_ENV=production

# Set CORS (replace with your actual domain)
heroku config:set FRONTEND_URL=https://your-app-name.herokuapp.com
heroku config:set ALLOWED_ORIGINS=https://your-app-name.herokuapp.com

# Optional: Custom rate limits
heroku config:set RATE_LIMIT_MAX_REQUESTS=100
heroku config:set AUTH_RATE_LIMIT_MAX_REQUESTS=5

# Verify all config
heroku config
```

### 3. Deploy Application

```bash
# Commit all changes
git add .
git commit -m "Configure for Heroku deployment"

# Deploy to Heroku
git push heroku main

# Check deployment status
heroku logs --tail
```

### 4. Database Setup

```bash
# Migrations run automatically via Procfile release phase
# Verify migrations
heroku run npx prisma migrate status

# Seed demo data (optional)
heroku run npm run db:seed

# Check database
heroku pg:info
```

### 5. Configure Backups

```bash
# Open Heroku Scheduler
heroku addons:open scheduler

# Add job in web dashboard:
# - Schedule: Daily at 2:00 AM
# - Command: bash scripts/heroku-backup.sh

# Or use Heroku's automatic backups
heroku pg:backups:schedule DATABASE_URL --at '02:00 UTC'
```

### 6. Verify Deployment

```bash
# Open application
heroku open

# Check health endpoint
curl https://your-app-name.herokuapp.com/api/health

# Monitor logs
heroku logs --tail

# Check dyno status
heroku ps
```

---

## 📋 Post-Deployment Verification

### Application Health

- [ ] Application accessible at Heroku URL
- [ ] Health endpoint returns 200 OK
- [ ] Frontend loads correctly
- [ ] API endpoints respond correctly
- [ ] Database queries working
- [ ] Authentication working
- [ ] Map functionality working
- [ ] All modules accessible

### Security Verification

```bash
# Check HTTPS
curl -I https://your-app-name.herokuapp.com

# Test rate limiting
for i in {1..110}; do curl https://your-app-name.herokuapp.com/api/health; done

# Verify security headers
curl -I https://your-app-name.herokuapp.com | grep -E "Strict-Transport-Security|X-Content-Type-Options|X-Frame-Options"

# Test CORS
curl -H "Origin: https://malicious-site.com" -I https://your-app-name.herokuapp.com/api/health
```

### Database Verification

```bash
# Check database connection
heroku pg:info

# Test backup
heroku pg:backups:capture
heroku pg:backups

# Verify data integrity
heroku run npx prisma db pull
```

### Performance Testing

```bash
# Test response times
curl -w "@curl-format.txt" -o /dev/null -s https://your-app-name.herokuapp.com/api/health

# Load test (use Apache Bench or similar)
ab -n 1000 -c 10 https://your-app-name.herokuapp.com/api/health
```

---

## 🔄 GitHub Automated Deployment (Optional)

### Setup GitHub Secrets

In your GitHub repository settings → Secrets and variables → Actions:

1. Add `HEROKU_API_KEY`: Your Heroku API key (from `heroku auth:token`)
2. Add `HEROKU_APP_NAME`: Your app name (e.g., `your-app-name`)
3. Add `HEROKU_EMAIL`: Your Heroku account email

### Enable Workflow

The workflow file `.github/workflows/heroku-deploy.yml` is already created.

Every push to `main` or `production` branch will automatically deploy to Heroku.

---

## 📊 Monitoring Setup

### Heroku Dashboard

- Monitor dyno metrics: https://dashboard.heroku.com/apps/your-app-name/metrics
- View logs: https://dashboard.heroku.com/apps/your-app-name/logs
- Check addons: https://dashboard.heroku.com/apps/your-app-name/resources

### Application Monitoring

```bash
# Real-time logs
heroku logs --tail

# Filter by severity
heroku logs --tail | grep ERROR

# Dyno status
heroku ps

# Database metrics
heroku pg:info
heroku pg:ps
```

### Set Up Alerts (Optional - requires paid addons)

Consider adding:

- **New Relic**: Application performance monitoring
- **Sentry**: Error tracking and monitoring
- **Scout APM**: Application performance insights

---

## 🛠 Maintenance Tasks

### Daily

- [ ] Check application logs for errors
- [ ] Verify backup completed successfully
- [ ] Monitor application performance

### Weekly

- [ ] Review security logs
- [ ] Check database size and performance
- [ ] Update dependencies if needed
- [ ] Test backup restore procedure

### Monthly

- [ ] Security audit (npm audit)
- [ ] Review and rotate JWT secrets
- [ ] Database optimization (VACUUM, ANALYZE)
- [ ] Review and update documentation

---

## 🆘 Rollback Procedure

If deployment fails:

```bash
# View recent releases
heroku releases

# Rollback to previous version
heroku rollback v123  # Replace with actual version

# Verify rollback
heroku ps
heroku logs --tail
```

---

## 📞 Support Contacts

- **Heroku Support**: https://help.heroku.com/
- **Application Issues**: Check `HEROKU_DEPLOYMENT.md`
- **Security Issues**: Check `SECURITY.md`

---

## 🎯 Success Criteria

Deployment is successful when:

- [ ] ✅ Application accessible at https://your-app-name.herokuapp.com
- [ ] ✅ Health check returns 200 OK with correct response
- [ ] ✅ All API endpoints working
- [ ] ✅ Database queries performing well (<100ms)
- [ ] ✅ Frontend loads in <3 seconds
- [ ] ✅ Authentication working correctly
- [ ] ✅ Backups scheduled and working
- [ ] ✅ Logs being collected
- [ ] ✅ SSL certificate active
- [ ] ✅ Security headers present
- [ ] ✅ Rate limiting active
- [ ] ✅ No errors in production logs

---

## 🔐 Generated Credentials

**JWT Secret** (save this securely):

```
Q115UgoO815omnohqEQBw6bRl4iWifo2xnrWqdGZu3Wpk3DtNWEAH5iI6esbEBRDewFI8v0HBYHTdyi9lbX+uA==
```

**Set on Heroku**:

```bash
heroku config:set JWT_SECRET="Q115UgoO815omnohqEQBw6bRl4iWifo2xnrWqdGZu3Wpk3DtNWEAH5iI6esbEBRDewFI8v0HBYHTdyi9lbX+uA=="
```

---

**Last Updated**: December 11, 2025  
**Status**: Ready for Heroku Deployment ✅
