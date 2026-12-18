#!/bin/bash

echo "🔍 Property Management System - Installation Verification"
echo "=========================================================="
echo ""

# Check Node.js
echo "✓ Checking Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo "  Node.js version: $NODE_VERSION"
else
    echo "  ❌ Node.js not found. Please install Node.js 18+"
    exit 1
fi

# Check npm
echo "✓ Checking npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo "  npm version: $NPM_VERSION"
else
    echo "  ❌ npm not found."
    exit 1
fi

# Check dependencies
echo ""
echo "✓ Checking dependencies..."
if [ -d "node_modules" ]; then
    echo "  Dependencies installed ✓"
else
    echo "  ❌ Dependencies not installed. Run: npm install"
    exit 1
fi

# Check Prisma
echo ""
echo "✓ Checking Prisma..."
if [ -f "prisma/schema.prisma" ]; then
    echo "  Schema file found ✓"
else
    echo "  ❌ Prisma schema not found"
    exit 1
fi

# Check .env
echo ""
echo "✓ Checking environment variables..."
if [ -f ".env" ]; then
    echo "  .env file found ✓"
    
    if grep -q "DATABASE_URL" .env; then
        echo "  DATABASE_URL configured ✓"
    else
        echo "  ⚠️  DATABASE_URL not found in .env"
    fi
    
    if grep -q "NEXTAUTH_SECRET" .env; then
        echo "  NEXTAUTH_SECRET configured ✓"
    else
        echo "  ⚠️  NEXTAUTH_SECRET not found in .env"
    fi
else
    echo "  ⚠️  .env file not found"
fi

# Check Prisma client
echo ""
echo "✓ Checking Prisma client..."
if [ -d "node_modules/@prisma/client" ]; then
    echo "  Prisma client generated ✓"
else
    echo "  ❌ Prisma client not generated. Run: npm run db:generate"
    exit 1
fi

# Check for build files
echo ""
echo "✓ Checking Next.js setup..."
if [ -d ".next" ]; then
    echo "  Next.js build cache exists ✓"
else
    echo "  ℹ️  No build cache (this is normal for first run)"
fi

# Summary
echo ""
echo "=========================================================="
echo "📋 Verification Summary"
echo "=========================================================="
echo ""
echo "✅ All critical checks passed!"
echo ""
echo "📚 Next Steps:"
echo "  1. Run database migrations: npm run db:migrate"
echo "  2. Seed demo data (optional): npm run db:seed"
echo "  3. Start development server: npm run dev"
echo "  4. Open http://localhost:3000"
echo ""
echo "📖 Documentation:"
echo "  - README.md - Full documentation"
echo "  - QUICKSTART.md - Quick setup guide"
echo "  - DEPLOYMENT.md - Production deployment"
echo "  - PROJECT_SUMMARY.md - Project overview"
echo ""
echo "🎉 Ready to build your property management empire!"
echo ""
