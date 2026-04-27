#!/bin/bash
# HERMES Production Security Check Script
# Run before deployment to verify security configuration

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔒 HERMES Production Security Check"
echo "===================================="
echo ""

ERRORS=0
WARNINGS=0

# Function to check
check_pass() {
    echo -e "${GREEN}✓${NC} $1"
}

check_fail() {
    echo -e "${RED}✗${NC} $1"
    ((ERRORS++))
}

check_warn() {
    echo -e "${YELLOW}⚠${NC} $1"
    ((WARNINGS++))
}

# 1. Environment File Check
echo "Checking environment configuration..."
if [ -f ".env.production" ]; then
    check_pass ".env.production exists"
    
    # Check JWT_SECRET
    JWT_SECRET=$(grep "^JWT_SECRET=" .env.production | cut -d'=' -f2 | tr -d '"' | tr -d "'")
    if [ -z "$JWT_SECRET" ]; then
        check_fail "JWT_SECRET not set"
    elif [ ${#JWT_SECRET} -lt 64 ]; then
        check_warn "JWT_SECRET should be at least 64 characters (current: ${#JWT_SECRET})"
    elif echo "$JWT_SECRET" | grep -qiE '(your_super_secure|change.?in.?production|changeme|placeholder|^secret$)'; then
        check_fail "JWT_SECRET is still a placeholder value"
    else
        check_pass "JWT_SECRET is strong (${#JWT_SECRET} characters)"
    fi
    
    # Check NODE_ENV
    if grep -q "NODE_ENV=production" .env.production; then
        check_pass "NODE_ENV set to production"
    else
        check_fail "NODE_ENV not set to production"
    fi
    
    # Check DATABASE_URL
    if grep -q "DATABASE_URL.*postgresql" .env.production; then
        check_pass "PostgreSQL configured"
    else
        check_warn "Database may not be PostgreSQL"
    fi
    
else
    check_fail ".env.production not found"
fi

echo ""

# 2. Security Dependencies
echo "Checking security dependencies..."
if grep -q "helmet" package.json; then
    check_pass "Helmet.js installed"
else
    check_fail "Helmet.js not installed"
fi

if grep -q "express-rate-limit" package.json; then
    check_pass "Rate limiting installed"
else
    check_fail "Rate limiting not installed"
fi

echo ""

# 3. File Permissions
echo "Checking file permissions..."
if [ -f ".env.production" ]; then
    PERMS=$(stat -c "%a" .env.production 2>/dev/null || stat -f "%A" .env.production 2>/dev/null)
    if [ "$PERMS" = "600" ] || [ "$PERMS" = "400" ]; then
        check_pass ".env.production permissions are secure ($PERMS)"
    else
        check_warn ".env.production should have 600 permissions (current: $PERMS)"
    fi
fi

echo ""

# 4. Git Security
echo "Checking Git configuration..."
if grep -q ".env" .gitignore 2>/dev/null; then
    check_pass ".env files in .gitignore"
else
    check_fail ".env files not in .gitignore"
fi

if [ -d ".git" ]; then
    if git log --all --full-history -- ".env*" | grep -q "JWT_SECRET\|DATABASE_URL\|PASSWORD"; then
        check_warn "Secrets may have been committed to git history"
    else
        check_pass "No secrets found in git history"
    fi
fi

echo ""

# 5. SSL Certificate Check
# Bash's `[ -f "/path/with/glob/*" ]` does NOT expand the glob — use compgen.
echo "Checking SSL configuration..."
if compgen -G "/etc/letsencrypt/live/*/fullchain.pem" > /dev/null 2>&1 || \
   [ -f "/etc/ssl/certs/hermes.crt" ]; then
    check_pass "SSL certificate found"
else
    check_warn "SSL certificate not found - HTTPS not configured"
fi

echo ""

# 6. Backup Configuration
echo "Checking backup configuration..."
if [ -f "scripts/backup.sh" ]; then
    check_pass "Backup script exists"
    
    if crontab -l 2>/dev/null | grep -q "backup.sh"; then
        check_pass "Backup cron job configured"
    else
        check_warn "Backup cron job not found"
    fi
else
    check_fail "Backup script not found"
fi

echo ""

# 7. Security Headers Check (if server is running)
echo "Checking security headers..."
if curl -s -I http://localhost:3001/api/health > /dev/null 2>&1; then
    HEADERS=$(curl -s -I http://localhost:3001/api/health)
    
    if echo "$HEADERS" | grep -q "X-Content-Type-Options"; then
        check_pass "Security headers configured"
    else
        check_warn "Security headers may not be properly configured"
    fi
else
    check_warn "Server not running - cannot check headers"
fi

echo ""

# 8. Database Security
echo "Checking database security..."
if command -v psql &> /dev/null; then
    check_pass "PostgreSQL client installed"
else
    check_warn "PostgreSQL client not found"
fi

echo ""

# 9. Monitoring Setup
echo "Checking monitoring configuration..."
if [ -f "monitoring/prometheus.yml" ]; then
    check_pass "Prometheus configuration exists"
else
    check_warn "Prometheus not configured"
fi

if [ -f "ecosystem.config.cjs" ]; then
    check_pass "PM2 configuration exists"
else
    check_warn "PM2 not configured"
fi

echo ""

# 10. Firewall Check
echo "Checking firewall..."
if command -v ufw &> /dev/null; then
    if sudo ufw status | grep -q "Status: active"; then
        check_pass "UFW firewall active"
    else
        check_warn "UFW firewall not active"
    fi
else
    check_warn "UFW not installed"
fi

echo ""
echo "===================================="
echo "Summary:"
echo -e "${RED}✗ Failed checks${NC}: $ERRORS"
echo -e "${YELLOW}⚠ Warnings${NC}: $WARNINGS"
echo ""

if [ $ERRORS -gt 0 ]; then
    echo -e "${RED}❌ Security check FAILED - Fix errors before deploying${NC}"
    exit 1
elif [ $WARNINGS -gt 5 ]; then
    echo -e "${YELLOW}⚠️  Security check passed with warnings - Review before deploying${NC}"
    exit 0
else
    echo -e "${GREEN}✅ Security check PASSED - Ready for production${NC}"
    exit 0
fi
