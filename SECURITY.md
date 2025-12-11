# HERMES Security Hardening Guide

## 🔒 Production Security Checklist

### ✅ **1. HTTPS/TLS Configuration**

**Status**: ⚠️ REQUIRED

#### Let's Encrypt SSL Certificate

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal (certbot adds this automatically)
sudo certbot renew --dry-run
```

#### Manual SSL Certificate

```bash
# Copy certificates
sudo cp your-cert.crt /etc/ssl/certs/hermes.crt
sudo cp your-key.key /etc/ssl/private/hermes.key

# Set permissions
sudo chmod 600 /etc/ssl/private/hermes.key
sudo chmod 644 /etc/ssl/certs/hermes.crt
```

#### Verify SSL Configuration

```bash
# Test SSL
openssl s_client -connect your-domain.com:443

# Check SSL rating
# Visit: https://www.ssllabs.com/ssltest/
```

---

### ✅ **2. JWT Secret Generation**

**Status**: ⚠️ CRITICAL

```bash
# Generate strong JWT secret (64+ characters)
openssl rand -base64 64

# Add to .env.production
JWT_SECRET="<paste_generated_secret_here>"
```

**Never:**

- Use default or weak secrets
- Commit JWT_SECRET to version control
- Share secrets between environments
- Use the same secret as example files

---

### ✅ **3. Database Security**

**Status**: ⚠️ CRITICAL

#### PostgreSQL Hardening

```bash
# Edit PostgreSQL config
sudo nano /etc/postgresql/*/main/postgresql.conf

# Recommended settings:
listen_addresses = 'localhost'
max_connections = 100
shared_buffers = 256MB
ssl = on
ssl_cert_file = '/etc/ssl/certs/ssl-cert-snakeoil.pem'
ssl_key_file = '/etc/ssl/private/ssl-cert-snakeoil.key'
```

#### Connection Security

```bash
# Edit pg_hba.conf
sudo nano /etc/postgresql/*/main/pg_hba.conf

# Use scram-sha-256 authentication
local   all             all                                     peer
host    all             all             127.0.0.1/32            scram-sha-256
host    all             all             ::1/128                 scram-sha-256
```

#### Strong Database Password

```bash
# Change PostgreSQL password
sudo -u postgres psql
ALTER USER hermes WITH PASSWORD 'very_strong_password_here';
\q
```

#### Database Backup Encryption

```bash
# Backup with encryption
pg_dump -U hermes hermes_prod | gzip | gpg -c > backup_encrypted.sql.gz.gpg

# Restore encrypted backup
gpg -d backup_encrypted.sql.gz.gpg | gunzip | psql -U hermes hermes_prod
```

---

### ✅ **4. CORS Configuration**

**Status**: ✅ IMPLEMENTED

Current configuration restricts CORS to specified domains:

```typescript
// Production
ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
```

**Verify:**

```bash
# Test CORS
curl -H "Origin: https://malicious-site.com" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS --verbose \
     https://your-domain.com/api/auth/login
```

---

### ✅ **5. Rate Limiting**

**Status**: ✅ IMPLEMENTED

#### Current Limits

- **General API**: 100 requests per 15 minutes
- **Auth Endpoints**: 5 requests per 15 minutes

#### Customize Limits

```env
# .env.production
RATE_LIMIT_WINDOW_MS=900000          # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100          # General API
AUTH_RATE_LIMIT_WINDOW_MS=900000     # 15 minutes
AUTH_RATE_LIMIT_MAX_REQUESTS=5       # Authentication
```

#### Test Rate Limiting

```bash
# Test auth rate limit
for i in {1..10}; do
  curl -X POST https://your-domain.com/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
  echo ""
done
```

---

### ✅ **6. Helmet.js Security Headers**

**Status**: ✅ IMPLEMENTED

#### Verify Headers

```bash
# Check security headers
curl -I https://your-domain.com

# Expected headers:
# Strict-Transport-Security: max-age=31536000; includeSubDomains
# X-Content-Type-Options: nosniff
# X-Frame-Options: SAMEORIGIN
# X-XSS-Protection: 1; mode=block
# Content-Security-Policy: ...
```

#### Test Security Headers

Visit: https://securityheaders.com/?q=your-domain.com

**Target Score**: A or A+

---

### ✅ **7. Environment Variables**

**Status**: ⚠️ ACTION REQUIRED

#### Security Best Practices

```bash
# Set proper file permissions
chmod 600 .env.production
chown deploy:deploy .env.production

# Never commit .env files
echo ".env*" >> .gitignore
echo "!.env.example" >> .gitignore
```

#### Required Variables Checklist

- [ ] `JWT_SECRET` - Strong random string (64+ chars)
- [ ] `DATABASE_URL` - PostgreSQL connection string
- [ ] `POSTGRES_PASSWORD` - Strong database password
- [ ] `FRONTEND_URL` - Your production domain
- [ ] `ALLOWED_ORIGINS` - Comma-separated allowed domains
- [ ] `NODE_ENV=production`

---

### ✅ **8. Dependency Security**

**Status**: 🔄 ONGOING

#### Regular Security Audits

```bash
# Check for vulnerabilities
npm audit

# Fix vulnerabilities automatically
npm audit fix

# Update dependencies
npm update --legacy-peer-deps

# Check outdated packages
npm outdated
```

#### Automated Security Scanning

```bash
# Install Snyk
npm install -g snyk

# Authenticate
snyk auth

# Test for vulnerabilities
snyk test

# Monitor continuously
snyk monitor
```

#### Dependabot Setup (GitHub)

1. Enable Dependabot in repository settings
2. Configure `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: 'npm'
    directory: '/'
    schedule:
      interval: 'weekly'
    open-pull-requests-limit: 10
```

---

### ✅ **9. Automated Backups**

**Status**: ✅ CONFIGURED

#### Setup Automated Backups

```bash
# Make backup script executable
chmod +x scripts/backup.sh

# Test backup
./scripts/backup.sh

# Schedule daily backups at 2 AM
sudo crontab -e
0 2 * * * /var/www/hermes/scripts/backup.sh

# Verify cron job
sudo crontab -l
```

#### Backup Verification

```bash
# List backups
ls -lh /var/backups/hermes/

# Test restore (on staging environment)
./scripts/restore.sh /var/backups/hermes/latest_backup.sql.gz
```

#### Off-site Backup Sync

```bash
# Sync to S3 (example)
aws s3 sync /var/backups/hermes/ s3://your-backup-bucket/hermes/

# Sync to remote server
rsync -avz /var/backups/hermes/ backup-server:/backups/hermes/
```

---

### ✅ **10. Monitoring & Alerts**

**Status**: ✅ CONFIGURED

#### Prometheus + Grafana

```bash
# Access Grafana
http://your-server:3000

# Default dashboards configured:
# - Node Exporter Full (System metrics)
# - HERMES Application Metrics
# - PostgreSQL Metrics
```

#### Alert Configuration

Edit `monitoring/alerts.yml` for custom alerts:

```yaml
- alert: HighErrorRate
  expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
  for: 5m
  annotations:
    summary: 'High error rate detected'
```

#### Sentry Error Tracking

```bash
# Sign up at sentry.io
# Get DSN and add to .env.production
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

---

### ✅ **11. Log Management**

**Status**: ✅ CONFIGURED

#### Log Rotation

```bash
# Create logrotate config
sudo nano /etc/logrotate.d/hermes

# Add configuration:
/var/log/hermes/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 0640 deploy deploy
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}

# Test logrotate
sudo logrotate -f /etc/logrotate.d/hermes
```

#### Log Monitoring

```bash
# Real-time log monitoring
tail -f /var/log/hermes/app.log

# Search logs for errors
grep -i error /var/log/hermes/app.log

# Count error rates
grep -c "ERROR" /var/log/hermes/app.log
```

---

## 🔐 Additional Security Measures

### Firewall (UFW)

```bash
sudo ufw enable
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw status verbose
```

### Fail2Ban (Brute Force Protection)

```bash
# Install Fail2Ban
sudo apt install fail2ban

# Configure for Nginx
sudo nano /etc/fail2ban/jail.local

[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/hermes_error.log
maxretry = 3
bantime = 3600

# Restart Fail2Ban
sudo systemctl restart fail2ban
```

### SSH Hardening

```bash
sudo nano /etc/ssh/sshd_config

# Recommended settings:
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
Port 2222  # Change default port
AllowUsers deploy

sudo systemctl restart sshd
```

---

## 🎯 Security Testing

### Penetration Testing Checklist

- [ ] SQL Injection testing on all endpoints
- [ ] XSS vulnerability scanning
- [ ] CSRF token validation
- [ ] Rate limiting effectiveness
- [ ] Authentication bypass attempts
- [ ] Session management testing
- [ ] File upload vulnerabilities
- [ ] API endpoint fuzzing

### Automated Security Scanning

```bash
# OWASP ZAP (API Security)
docker run -t owasp/zap2docker-stable zap-api-scan.py \
  -t https://your-domain.com/api \
  -f openapi

# Nikto Web Server Scanner
nikto -h https://your-domain.com
```

---

## 📋 Production Launch Checklist

Before going live, verify:

- [ ] All environment variables properly set
- [ ] JWT_SECRET is strong and unique
- [ ] Database password is strong
- [ ] SSL certificate installed and valid
- [ ] CORS restricted to production domains only
- [ ] Rate limiting active and tested
- [ ] Security headers verified (A+ rating)
- [ ] Automated backups scheduled and tested
- [ ] Monitoring dashboards configured
- [ ] Log rotation configured
- [ ] Firewall rules active
- [ ] Fail2Ban configured
- [ ] Demo account disabled or password changed
- [ ] Security audit completed
- [ ] Incident response plan documented
- [ ] Team trained on security procedures

---

## 🚨 Incident Response

### In Case of Security Breach

1. **Isolate**: Immediately block suspicious IPs

   ```bash
   sudo ufw deny from <suspicious-ip>
   ```

2. **Investigate**: Check logs for intrusion

   ```bash
   grep -i <suspicious-ip> /var/log/nginx/hermes_access.log
   ```

3. **Rotate Secrets**: Change JWT_SECRET, database passwords
4. **Notify Users**: If user data compromised
5. **Patch**: Fix vulnerability immediately
6. **Document**: Record incident details
7. **Review**: Improve security measures

---

## 📞 Security Contacts

- **Security Issues**: security@your-domain.com
- **Emergency Contact**: +XX XXX XXX XXXX
- **Incident Response Team**: [Team Contact Info]

---

_Last Updated: December 11, 2025_
_Review Security Measures Quarterly_
