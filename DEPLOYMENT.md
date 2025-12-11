# HERMES Production Deployment Guide

## 🚀 Quick Start with Docker

### Prerequisites

- Docker & Docker Compose installed
- Domain name configured with SSL certificate
- Strong passwords generated

### 1. Environment Setup

```bash
# Copy and configure environment variables
cp .env.production.example .env.production

# Generate strong JWT secret
openssl rand -base64 64

# Edit .env.production with your values
nano .env.production
```

**Required variables:**

```env
DATABASE_URL="postgresql://username:password@postgres:5432/hermes_prod"
JWT_SECRET="your_64_character_secret_here"
POSTGRES_PASSWORD="strong_postgres_password"
GRAFANA_PASSWORD="strong_grafana_password"
FRONTEND_URL="https://your-domain.com"
```

### 2. Deploy with Docker Compose

```bash
# Build and start all services
docker-compose -f docker-compose.prod.yml up -d

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f api
```

### 3. Initialize Database

```bash
# Run migrations
docker-compose -f docker-compose.prod.yml exec api npx prisma migrate deploy

# Seed demo data (optional)
docker-compose -f docker-compose.prod.yml exec api npm run db:seed
```

### 4. SSL Certificate Setup (Let's Encrypt)

```bash
# Install Certbot
sudo apt install certbot

# Get certificate
sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# Certificates will be in /etc/letsencrypt/live/your-domain.com/
```

### 5. Access Services

- **Application**: https://your-domain.com
- **API**: https://your-domain.com/api
- **Grafana Dashboard**: http://your-server:3000
- **Prometheus**: http://your-server:9090

---

## 📦 PM2 Deployment (Alternative)

### 1. Install Dependencies

```bash
npm install --legacy-peer-deps
npm install -g pm2
```

### 2. Setup PostgreSQL

```bash
# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Create database and user
sudo -u postgres psql
CREATE DATABASE hermes_prod;
CREATE USER hermes WITH ENCRYPTED PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE hermes_prod TO hermes;
\q
```

### 3. Configure Environment

```bash
cp .env.production.example .env
# Edit .env with your settings
nano .env
```

### 4. Build and Migrate

```bash
npm run build
npx prisma migrate deploy
npx prisma generate
```

### 5. Start with PM2

```bash
# Start application
pm2 start ecosystem.config.cjs --env production

# Save PM2 configuration
pm2 save

# Enable PM2 startup on boot
pm2 startup systemd
```

### 6. Setup Nginx

```bash
# Copy nginx configuration
sudo cp nginx.conf /etc/nginx/sites-available/hermes
sudo ln -s /etc/nginx/sites-available/hermes /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

---

## 🔒 Security Checklist

### ✅ Required Before Production

- [ ] **HTTPS/TLS enabled** - SSL certificate installed and configured
- [ ] **Strong JWT_SECRET** - Minimum 64 characters, randomly generated
- [ ] **Database secured** - PostgreSQL with strong password, no default credentials
- [ ] **CORS restricted** - Only production domain(s) allowed
- [ ] **Rate limiting active** - Auth endpoints limited to 5 req/15min
- [ ] **Helmet.js enabled** - Security headers configured
- [ ] **Environment variables secured** - No secrets in code
- [ ] **Firewall configured** - Only necessary ports open (80, 443)
- [ ] **Backups automated** - Daily backups with 30-day retention
- [ ] **Monitoring active** - Prometheus + Grafana dashboards
- [ ] **Logs configured** - Application and access logs rotating
- [ ] **Dependencies updated** - All packages at latest secure versions

### Database Security

```bash
# PostgreSQL configuration
sudo nano /etc/postgresql/*/main/pg_hba.conf

# Restrict connections to localhost only
local   all             all                                     peer
host    all             all             127.0.0.1/32            scram-sha-256
host    all             all             ::1/128                 scram-sha-256
```

### Firewall Setup (UFW)

```bash
# Enable firewall
sudo ufw enable

# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Check status
sudo ufw status
```

---

## 📊 Monitoring Setup

### Grafana Dashboard

1. Access Grafana at http://your-server:3000
2. Login with credentials from .env.production
3. Go to Dashboards → Browse
4. Import dashboard ID: 1860 (Node Exporter Full)
5. Configure alerts for email/Slack notifications

### Prometheus Alerts

```bash
# Test alert configuration
docker-compose -f docker-compose.prod.yml exec prometheus promtool check config /etc/prometheus/prometheus.yml

# View active alerts
curl http://localhost:9090/api/v1/alerts
```

---

## 💾 Backup & Restore

### Automated Daily Backups

```bash
# Make scripts executable
chmod +x scripts/backup.sh
chmod +x scripts/restore.sh

# Add to crontab for daily 2 AM backups
crontab -e
0 2 * * * /path/to/hermes/scripts/backup.sh
```

### Manual Backup

```bash
# Create backup
./scripts/backup.sh

# Backups are stored in /var/backups/hermes/
```

### Restore Database

```bash
# Restore from backup
./scripts/restore.sh /var/backups/hermes/hermes_backup_20251211_020000.sql.gz
```

---

## 🔄 Updates & Maintenance

### Update Application

```bash
# Pull latest code
git pull origin main

# Install dependencies
npm install --legacy-peer-deps

# Run migrations
npx prisma migrate deploy

# Build frontend
npm run build

# Restart with zero downtime
pm2 reload ecosystem.config.cjs --env production
```

### Update Dependencies

```bash
# Check for updates
npm outdated

# Update packages
npm update --legacy-peer-deps

# Run security audit
npm audit
npm audit fix
```

---

## 🐛 Troubleshooting

### Check Logs

```bash
# PM2 logs
pm2 logs hermes-api

# Nginx logs
sudo tail -f /var/log/nginx/hermes_error.log

# Application logs
tail -f /var/log/hermes/app.log

# Docker logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Database Connection Issues

```bash
# Test PostgreSQL connection
psql -U hermes -d hermes_prod -h localhost

# Check PostgreSQL status
sudo systemctl status postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### Performance Issues

```bash
# Check resource usage
pm2 monit

# Database performance
docker-compose -f docker-compose.prod.yml exec postgres pg_stat_statements

# Analyze slow queries
EXPLAIN ANALYZE SELECT * FROM ...;
```

---

## 📞 Support & Monitoring

- **Error Tracking**: Configure Sentry DSN in .env.production
- **Uptime Monitoring**: Use UptimeRobot or similar service
- **Log Management**: Consider ELK stack or Papertrail for centralized logs
- **Performance**: Monitor with Grafana dashboards

---

## 🔐 Security Updates

- Keep Node.js updated to LTS version
- Run `npm audit` regularly
- Update Prisma and dependencies monthly
- Review security advisories for dependencies
- Rotate JWT_SECRET periodically
- Review access logs for suspicious activity

---

## Demo Account

After seeding, demo account is available:

- **Email**: demo@hermes.mil
- **Password**: demo1234

**⚠️ IMPORTANT**: Delete or change demo credentials in production!
