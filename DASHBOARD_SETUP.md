# Dashboard Setup - Quick Start

## Step 0: Create Database Table

First, you need to create the `dashboard_metrics` table in your database:

```bash
npx prisma migrate dev --name add_dashboard_metrics
```

This will:
- ✅ Create the migration file
- ✅ Apply it to your database
- ✅ Generate the Prisma client with the new table

## Step 1: Initialize Dashboard Metrics

Run this command to populate the dashboard metrics table with data from your existing database:

```bash
npm run dashboard:init
```

This will:
- ✅ Calculate metrics for all users in your database
- ✅ Generate metrics for current month + last 3 months
- ✅ Display a summary of each user's data
- ✅ Skip users with no properties

**Expected Output:**
```
🚀 Starting dashboard metrics initialization...

📊 Found 2 user(s) to process

👤 Processing user: John Landlord (john@example.com)
   📦 Found 3 property(ies)
   ✓ Metrics for Feb 2026 already exist - updating...
   ✅ Metrics for Feb 2026 saved successfully
   ⏳ Calculating metrics for Jan 2026...
   ✅ Metrics for Jan 2026 saved successfully
   ...

═══════════════════════════════════════════════════
✅ Dashboard metrics initialization complete!
📊 Processed: 8 metric records
❌ Errors: 0
═══════════════════════════════════════════════════

📈 Summary by User:

👤 John Landlord:
   Properties: 3
   Units: 12
   Active Tenants: 10
   Total Due (current month): $12000.00
   Total Collected: $9500.00
   Outstanding: $2500.00
   Late Payments: 2
   Payment Rate: 80.0%
```

## Step 2: Verify Dashboard

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Log in and navigate to the dashboard

3. You should now see:
   - ✅ Property count
   - ✅ Active tenant count  
   - ✅ Financial metrics (due, collected, outstanding)
   - ✅ Late payment statistics

## Step 3: Automatic Updates

From now on, the dashboard will **automatically update** when you:

- ✅ Create/edit properties
- ✅ Create/edit tenants
- ✅ Create/update payments
- ✅ Mark payments as paid
- ✅ Run monthly payment generation (cron job)

**No manual intervention needed!** 🎉

## Troubleshooting

### Command not found: tsx
Install tsx globally or use npx:
```bash
npm install -g tsx
# OR
npx tsx scripts/initialize-dashboard-metrics.ts
```

### "No users found in database"
Make sure you have users in your database. Create an account first.

### Dashboard still shows "Loading..."
Check browser console for errors. The API might have issues connecting to the database.

### Dashboard shows zeros
The metrics were calculated but there's no data. Verify you have:
- At least one property
- At least one tenant
- At least one payment record

### Need to recalculate?
You can run the initialization script again anytime. It will update existing metrics.

## Monthly Cron Job

The system automatically generates monthly payments on the 1st of each month at midnight.

**Manual trigger:**
```bash
curl -X POST http://localhost:3000/api/payments/generate \
  -H "Cookie: your-session-cookie"
```

This will:
1. Create payment records for all active tenants
2. Create reminder notifications
3. **Automatically sync dashboard metrics** ✅

## Learn More

- [DASHBOARD_SYNC_GUIDE.md](DASHBOARD_SYNC_GUIDE.md) - Technical documentation
- [DASHBOARD_CALCULATION_GUIDE.md](DASHBOARD_CALCULATION_GUIDE.md) - How metrics are calculated

---

**That's it!** Your dashboard is now optimized and will stay up-to-date automatically. 🚀
