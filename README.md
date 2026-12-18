# KinQuest - Property Management System

A complete property management platform with dual portals: one for landlords to manage properties and tenants, and one for super admins to view aggregated data and tenant scoring analytics.

## 🎯 Core Strategy

Free rental management software that:
- Landlords use daily to manage properties
- Payment behavior data is captured automatically
- Aggregated data becomes a valuable asset (tenant scoring)
- Monetization through tenant screening and analytics (Phase 2+)

## ✨ Features

### Landlord Portal

#### Property & Unit Management
- Create and manage unlimited properties
- Add units with rent, deposit, and additional costs
- Track property details and addresses

#### Tenant Management
- Fast tenant creation (< 1 minute)
- Store tenant information (name, phone, ID/passport)
- Lease management (start/end dates, rent due dates)
- Tenant status tracking (Active, Inactive, Evicted)
- **Multi-period payment support** (Monthly, Quarterly, Semi-annually, Annually, Biannually)
- **Advance payment handling** (pay multiple months at once)
- **Automatic verification code generation** for tenant screening

#### Payment Tracking
- Mark payments as: Paid, Partially Paid, Late, or Unpaid
- Auto-calculate days late and outstanding balance
- **Payment types:** Rent, Deposit, Other
- **Smart payment generation** based on payment frequency
- **Frequency-aware reminders** (adjusted timing for quarterly+ payments)
- Payment statements
- Arrears tracking

#### Tenant Verification & Screening
- **Generate API keys** for third-party integration
- **Search tenants** by ID, passport, email, phone, or verification code
- **Payment history verification** with detailed reports
- **Risk scoring** and rental recommendations
- **Public API** for integration with other property management systems
- See [VERIFICATION_API.md](VERIFICATION_API.md) for complete API documentation

#### Dashboard
- Rent due this month
- Late tenants list
- Total outstanding balance
- Recent payment activity
- Quick actions
- **Real-time updates** (no caching delays)

#### Additional Features
- Notes and incidents per tenant/unit
- Payment statements
- Export to PDF/CSV (coming soon)
- SMS/WhatsApp/Email reminders with payment frequency details

### Super Admin Portal

#### Platform Analytics
- Total users, properties, units, tenants
- Revenue statistics
- Payment analytics (paid, late, unpaid)

#### Tenant Scoring (Silent)
- **On-time payment rate**
- **Late payment frequency**
- **Average days late**
- **Consistency score** (0-100)
- **Risk score** (0-100, lower is better)
- **Trend analysis** (improving/declining)

#### Risk Analytics
- Tenant risk distribution (low/medium/high)
- Top performing tenants
- High-risk tenant identification
- Cross-landlord insights

## 🛠️ Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Authentication:** NextAuth.js
- **Styling:** Tailwind CSS
- **Language:** TypeScript

## 📦 Installation

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database running

### Setup Steps

1. **Navigate to the project directory:**
   ```bash
   cd /Users/sera4/Documents/applications/property-management-app
   ```

2. **Dependencies are already installed** ✅

3. **Set up your database:**
   
   Update the `.env` file with your PostgreSQL connection string if needed.
   The project is configured to use Prisma's local development database.

4. **Run database migrations:**
   ```bash
   npx prisma migrate dev
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

6. **Open your browser:**
   ```
   http://localhost:3000
   ```

## 🚀 Usage

### For Landlords

1. **Register** at `/register`
2. **Add Properties** - Create your first property
3. **Add Units** - Define units within properties
4. **Add Tenants** - Quick tenant creation with lease details
5. **Track Payments** - Mark rent as paid/unpaid/late
6. **Monitor Dashboard** - Daily overview of your portfolio

### For Super Admins

1. **Login** with SUPER_ADMIN role
2. **View Platform Analytics** - See all platform statistics
3. **Analyze Tenant Scores** - Silent background scoring of all tenants
4. **Risk Analytics** - Identify high-risk tenants across the platform

## 📊 Database Schema

### Key Models

- **User** - Landlords and Super Admins
- **Property** - Buildings or houses
- **Unit** - Individual rental units
- **Tenant** - Renters with lease information
- **Payment** - Rent payment records
- **TenantScore** - Silent scoring metrics
- **Note** - Notes, maintenance, incidents
- **Notification** - Reminder system

## 🔒 Security

- Password hashing with bcrypt
- JWT-based sessions
- Role-based access control (RBAC)
- Protected API routes
- Database cascading deletes

## 🎯 Monetization Strategy

### Phase 1 - FREE (Current)
- Unlimited properties and units
- Full feature access
- No credit card required
- Growth and data collection focus

### Phase 2 - Soft Paywalls
- Tenant lookup/screening
- Advanced reports
- Cross-landlord history
- API access

### Phase 3 - Enterprise/B2B
- Aggregated risk insights for banks
- Tenant behavior analytics
- Portfolio risk scoring
- Data licensing

## 📁 Project Structure

```
src/
├── app/
│   ├── api/              # API routes
│   │   ├── auth/         # Authentication
│   │   ├── properties/   # Property management
│   │   ├── units/        # Unit management
│   │   ├── tenants/      # Tenant management
│   │   ├── payments/     # Payment tracking
│   │   ├── dashboard/    # Landlord dashboard
│   │   └── admin/        # Super admin routes
│   ├── login/            # Login page
│   ├── register/         # Registration page
│   ├── dashboard/        # Landlord dashboard
│   ├── admin/            # Super admin portal
│   └── layout.tsx        # Root layout
├── components/
│   ├── ui/               # Reusable UI components
│   ├── Navigation.tsx    # Main navigation
│   └── Providers.tsx     # Session provider
├── lib/
│   ├── prisma.ts         # Prisma client
│   ├── auth.ts           # Auth utilities
│   └── auth-options.ts   # NextAuth config
└── prisma/
    └── schema.prisma     # Database schema
```

## 🔧 API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/auth/[...nextauth]` - NextAuth endpoints

### Landlord Routes
- `GET/POST /api/properties` - List/create properties
- `GET/PUT/DELETE /api/properties/[id]` - Property operations
- `GET/PUT/DELETE /api/units/[id]` - Unit operations
- `GET/POST /api/tenants` - List/create tenants
- `GET/PUT/DELETE /api/tenants/[id]` - Tenant operations
- `GET/POST /api/payments` - List/create payments
- `PUT/DELETE /api/payments/[id]` - Payment operations
- `GET /api/dashboard` - Dashboard data

### Super Admin Routes
- `GET /api/admin/dashboard` - Platform analytics
- `GET /api/admin/tenant-scores` - Tenant scoring data

## 🎨 UI Components

- **Card** - Container component
- **StatCard** - Statistics display
- **Button** - Styled button with variants
- **Input** - Form input with labels
- **Select** - Dropdown select
- **Navigation** - Main navigation bar

## 🔄 Tenant Scoring Algorithm

The system silently calculates tenant scores based on:

1. **On-time Payment Rate** - Percentage of payments made on time
2. **Late Payment Count** - Total number of late payments
3. **Average Days Late** - Average lateness across all payments
4. **Consistency Score** - 0-100 based on payment regularity
5. **Risk Score** - 0-100 (lower is better)
   - Formula: `100 - onTimeRate + (avgDaysLate * 2) + (recentLate * 5)`
6. **Trend Analysis** - Improving or declining behavior

Scores update automatically after each payment record.

## 📝 Environment Variables

```env
# Database
DATABASE_URL="prisma+postgres://localhost:..."

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-change-this-in-production"

# Email (Optional)
EMAIL_SERVER="smtp://..."
EMAIL_FROM="noreply@yourdomain.com"

# SMS/WhatsApp (Optional)
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_PHONE_NUMBER=""
```

## 🚧 Roadmap

- [ ] Add create unit API endpoint
- [ ] Complete properties page UI
- [ ] Complete tenants page UI
- [ ] Complete payments page UI
- [ ] Tenant portal (view payments, make requests)
- [ ] Automated rent reminders (SMS/WhatsApp/Email)
- [ ] PDF export for statements
- [ ] Bulk payment import
- [ ] Maintenance request tracking
- [ ] Lease document management
- [ ] Financial reports
- [ ] Mobile app
- [ ] Tenant screening API (monetization)
- [ ] Integration with payment processors

## 📄 License

MIT License - Free to use and modify

## ⚠️ Important Notes

1. **Tenant Scores are NOT exposed to landlords in MVP** - This is by design
2. **All scoring happens silently** - No public API endpoints for scores
3. **Super Admin only** - Scoring data visible only to SUPER_ADMIN role
4. **Data quality** - More payments = more accurate scoring
5. **Privacy compliant** - No PII exposure in aggregated data

## 🎉 Getting Started

1. Register as a landlord at http://localhost:3000/register
2. Add your first property
3. Create units within the property
4. Add tenants with lease info
5. Start tracking payments
6. Watch the dashboard update in real-time

The system will silently track payment behavior and build valuable tenant scoring data in the background!

## 🐛 Troubleshooting

**Database connection issues:**
- Make sure PostgreSQL is running
- Check your DATABASE_URL in `.env`
- Run `npx prisma migrate dev` to apply migrations

**Build errors:**
- Run `npm install` to ensure all dependencies are installed
- Run `npx prisma generate` to regenerate the Prisma client

**Authentication issues:**
- Make sure NEXTAUTH_SECRET is set in `.env`
- Clear your browser cookies and try again
