# 🚀 Quick Start Guide

Get your property management system running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- PostgreSQL running locally (or use Prisma's dev database)

## Installation Steps

### 1. Navigate to Project
```bash
cd /Users/sera4/Documents/applications/property-management-app
```

### 2. Generate Prisma Client
```bash
npm run db:generate
```

### 3. Run Database Migrations
```bash
npm run db:migrate
```

When prompted for a migration name, enter: `init`

### 4. Seed Demo Data (Optional)
```bash
npm run db:seed
```

This creates:
- Demo landlord account (landlord@demo.com / password123)
- Demo admin account (admin@demo.com / admin123)
- Sample properties, units, and tenants
- Payment history with tenant scores

### 5. Start Development Server
```bash
npm run dev
```

### 6. Open in Browser
```
http://localhost:3000
```

## Demo Accounts

### Landlord Portal
```
Email: landlord@demo.com
Password: password123
```

Access:
- Dashboard with payment overview
- Properties and units management
- Tenant management
- Payment tracking

### Super Admin Portal
```
Email: admin@demo.com
Password: admin123
```

Access:
- Platform-wide analytics
- Tenant scoring data
- Risk analysis
- User management

## First Steps Without Demo Data

### 1. Register Your Account
Go to http://localhost:3000/register and create an account

### 2. Add Your First Property
1. Click "Properties" in navigation
2. Click "Add Property"
3. Fill in property details:
   - Name: "My First Property"
   - Address: Your property address
   - Type: House/Apartment/Building
4. Save

### 3. Add Units
1. Open your property
2. Click "Add Unit"
3. Fill in unit details:
   - Unit name/number
   - Monthly rent
   - Deposit amount
   - Additional costs (water, electricity, levies)
4. Save

### 4. Add Tenants
1. Click "Tenants" in navigation
2. Click "Add Tenant"
3. Fill in tenant information:
   - Full name
   - Phone number
   - Email (optional)
   - ID/Passport (optional)
   - Lease start and end dates
   - Rent due day (1-31)
   - Select unit
4. Save

### 5. Track Payments
1. Click "Payments" in navigation
2. Click "Record Payment"
3. Select tenant and unit
4. Enter payment details:
   - Due date
   - Amount due
   - Amount paid
   - Status (Paid/Unpaid/Late/Partially Paid)
5. Save

The system will automatically:
- Calculate days late
- Update payment history
- Calculate tenant scores (silently)
- Update dashboard statistics

## Database Management

### View Database
```bash
npm run db:studio
```
Opens Prisma Studio at http://localhost:5555

### Reset Database
```bash
npm run db:reset
```
⚠️ Warning: This deletes all data!

### Create New Migration
```bash
npm run db:migrate
```

## Troubleshooting

### "Can't reach database server"

The project uses Prisma's local development database. Make sure:
1. No other database is blocking ports 51213-51215
2. Run `npx prisma migrate dev` to initialize the database

Alternatively, set up your own PostgreSQL database:

1. Install PostgreSQL
2. Create a database:
   ```sql
   CREATE DATABASE property_management;
   ```
3. Update `.env`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/property_management"
   ```
4. Run migrations:
   ```bash
   npm run db:migrate
   ```

### "Module not found" errors
```bash
npm install
npm run db:generate
```

### "NextAuth configuration error"
Make sure `.env` has:
```env
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-this-in-production"
```

### "Prisma Client not initialized"
```bash
npm run db:generate
```

## Next Steps

### For Landlords
1. ✅ Add all your properties
2. ✅ Create units for each property
3. ✅ Add your tenants
4. ✅ Start tracking payments
5. ✅ Check dashboard daily
6. ✅ Set up payment reminders (coming soon)

### For Development
1. ✅ Explore the codebase
2. ✅ Customize the UI
3. ✅ Add new features
4. ✅ Set up production deployment
5. ✅ Configure email/SMS notifications

## Useful Commands

```bash
# Development
npm run dev                    # Start dev server
npm run build                  # Build for production
npm run start                  # Start production server

# Database
npm run db:generate            # Generate Prisma client
npm run db:migrate             # Run migrations
npm run db:push               # Push schema changes
npm run db:studio             # Open Prisma Studio
npm run db:seed               # Seed demo data
npm run db:reset              # Reset database

# Code Quality
npm run lint                  # Run ESLint
```

## File Structure Overview

```
src/
├── app/
│   ├── api/                  # Backend API routes
│   ├── dashboard/            # Landlord dashboard
│   ├── admin/               # Super admin portal
│   ├── login/               # Login page
│   └── register/            # Registration page
├── components/
│   ├── ui/                  # Reusable components
│   └── Navigation.tsx       # Main navigation
└── lib/
    ├── prisma.ts            # Database client
    └── auth-options.ts      # Auth configuration

prisma/
├── schema.prisma            # Database schema
└── migrations/              # Database migrations
```

## Support

- 📖 Check [README.md](README.md) for full documentation
- 🚀 Check [DEPLOYMENT.md](DEPLOYMENT.md) for deployment guide
- 🗄️ Use `npm run db:studio` to inspect database
- 📊 Check API routes in `src/app/api/`

## What's Next?

1. **Customize branding** - Update colors, logo, app name
2. **Add features** - See roadmap in README.md
3. **Set up notifications** - Configure email/SMS
4. **Deploy** - See DEPLOYMENT.md
5. **Monetize** - Implement Phase 2 features

Happy property managing! 🏢
