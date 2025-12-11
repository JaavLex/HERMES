# HERMES - Quick Start Guide

## Development Setup (5 minutes)

### 1. Clone & Install

```bash
git clone https://github.com/JaavLex/MILLog-Manager.git hermes
cd hermes
npm install --legacy-peer-deps
```

### 2. Setup Database

```bash
# Creates SQLite database for development
npm run db:push
npm run db:seed
```

### 3. Start Development Server

```bash
npm start
```

Access at: http://localhost:5173

**Demo Login:**

- Email: `demo@hermes.mil`
- Password: `demo1234`

---

## Production Deployment (15 minutes)

### Option 1: Docker (Recommended)

```bash
# 1. Configure environment
cp .env.production.example .env.production
nano .env.production  # Add your settings

# 2. Generate JWT secret
openssl rand -base64 64

# 3. Start services
npm run docker:up

# 4. Initialize database
docker-compose -f docker-compose.prod.yml exec api npx prisma migrate deploy

# 5. Check status
npm run docker:logs
```

**Services Available:**

- API: http://localhost:3001
- Grafana: http://localhost:3000
- Prometheus: http://localhost:9090

### Option 2: PM2

```bash
# 1. Install PostgreSQL
sudo apt install postgresql

# 2. Create database
sudo -u postgres createdb hermes_prod

# 3. Configure environment
cp .env.production.example .env
nano .env

# 4. Build and migrate
npm run build
npm run db:migrate

# 5. Start with PM2
npm run start:prod
```

---

## Production Checklist

Before going live:

```bash
# 1. Security
✓ Strong JWT_SECRET set (64+ characters)
✓ HTTPS/SSL certificate installed
✓ Firewall configured (ports 80, 443)
✓ Demo account removed/changed

# 2. Database
✓ PostgreSQL configured
✓ Backups scheduled (crontab)
✓ Connection string secured

# 3. Monitoring
✓ Grafana dashboards configured
✓ Prometheus alerts active
✓ Log rotation enabled

# 4. Performance
✓ Rate limiting active
✓ Compression enabled
✓ CDN configured (optional)

# Test checklist
./scripts/security-check.sh
```

---

## Common Commands

```bash
# Development
npm start                    # Start dev server
npm run db:studio           # Open Prisma Studio

# Production
npm run start:prod          # Start with PM2
pm2 logs hermes-api         # View logs
pm2 monit                   # Monitor performance
pm2 restart hermes-api      # Restart app

# Docker
npm run docker:up           # Start containers
npm run docker:down         # Stop containers
npm run docker:logs         # View logs

# Database
npm run db:migrate          # Run migrations
npm run db:seed             # Seed demo data
npm run backup              # Create backup

# Monitoring
curl http://localhost:3001/api/health  # Health check
```

---

## Troubleshooting

### Issue: Can't connect to database

```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -U hermes -d hermes_prod -h localhost
```

### Issue: Port already in use

```bash
# Find process using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>
```

### Issue: Permission denied

```bash
# Fix permissions
chmod +x scripts/*.sh
chown -R $USER:$USER .
```

---

## Next Steps

1. **Read full documentation**: [DEPLOYMENT.md](./DEPLOYMENT.md)
2. **Security hardening**: [SECURITY.md](./SECURITY.md)
3. **Setup monitoring**: Configure Grafana dashboards
4. **Configure backups**: Schedule automated backups
5. **SSL certificate**: Install Let's Encrypt certificate

---

## Support

- **Documentation**: See `/docs` folder
- **Issues**: https://github.com/JaavLex/MILLog-Manager/issues
- **Security**: Read [SECURITY.md](./SECURITY.md)

---

**Built with ❤️ for Swiss Armed Forces Logistics**

Version: ALPHA-1.0 | Release: 11.12.25
