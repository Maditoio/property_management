# Deployment Guide

## Quick Start for Development

### 1. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 2. Create First User

1. Go to http://localhost:3000/register
2. Create your landlord account
3. Start adding properties!

### 3. Create Super Admin (Optional)

To access the admin portal, you need a SUPER_ADMIN user:

**Option A: Using Prisma Studio**
```bash
npx prisma studio
```
- Navigate to the `users` table
- Find your user
- Change `role` from `LANDLORD` to `SUPER_ADMIN`
- Save changes

**Option B: Using SQL**
```sql
UPDATE users SET role = 'SUPER_ADMIN' WHERE email = 'your@email.com';
```

**Option C: Direct registration with role override** (temporary for testing)
- Modify the registration API temporarily to set role as SUPER_ADMIN
- Register a new account
- Change it back

## Production Deployment

### Vercel Deployment (Recommended)

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin your-repo-url
   git push -u origin main
   ```

2. **Set up PostgreSQL Database:**
   - Use [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres)
   - Or [Supabase](https://supabase.com)
   - Or [Neon](https://neon.tech)
   - Or any PostgreSQL provider

3. **Deploy to Vercel:**
   ```bash
   npm install -g vercel
   vercel
   ```

4. **Set Environment Variables in Vercel:**
   - Go to your project settings
   - Add environment variables:
     ```
     DATABASE_URL=your-production-database-url
     NEXTAUTH_URL=https://your-domain.com
     NEXTAUTH_SECRET=your-production-secret
     ```

5. **Run Migrations:**
   After deployment, run migrations via Vercel CLI or directly in your database:
   ```bash
   npx prisma migrate deploy
   ```

### Docker Deployment

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://postgres:password@db:5432/kinquest
      - NEXTAUTH_URL=http://localhost:3000
      - NEXTAUTH_SECRET=your-secret-key
    depends_on:
      - db

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=kinquest
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

Run:
```bash
docker-compose up -d
docker-compose exec app npx prisma migrate deploy
```

### Railway Deployment

1. Create account at [Railway.app](https://railway.app)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Add PostgreSQL service
5. Set environment variables
6. Deploy!

### DigitalOcean App Platform

1. Push code to GitHub
2. Create new app in DigitalOcean
3. Connect to your GitHub repo
4. Add PostgreSQL database
5. Configure environment variables
6. Deploy

## Environment Variables

### Required
```env
DATABASE_URL="postgresql://..."
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
```

### Optional (for notifications)
```env
EMAIL_SERVER="smtp://user:password@smtp.provider.com:587"
EMAIL_FROM="noreply@yourdomain.com"
TWILIO_ACCOUNT_SID="your-twilio-sid"
TWILIO_AUTH_TOKEN="your-twilio-token"
TWILIO_PHONE_NUMBER="+1234567890"
```

## Post-Deployment Checklist

- [ ] Database migrations applied
- [ ] First user can register
- [ ] Login works
- [ ] Create test property
- [ ] Create test unit
- [ ] Create test tenant
- [ ] Record test payment
- [ ] Dashboard loads correctly
- [ ] Super admin user created
- [ ] Admin portal accessible
- [ ] SSL certificate active (HTTPS)
- [ ] Environment variables secured

## Database Backups

### Automated Backups (Recommended)

Most PostgreSQL providers offer automated backups:
- **Vercel Postgres**: Automatic daily backups
- **Supabase**: Point-in-time recovery
- **Neon**: Automatic backups
- **AWS RDS**: Automated backups with retention

### Manual Backup

```bash
# Backup
pg_dump DATABASE_URL > backup.sql

# Restore
psql DATABASE_URL < backup.sql
```

### Prisma Backup Script

Create `scripts/backup.ts`:

```typescript
import { PrismaClient } from '@prisma/client'
import fs from 'fs'

const prisma = new PrismaClient()

async function backup() {
  const users = await prisma.user.findMany()
  const properties = await prisma.property.findMany()
  const units = await prisma.unit.findMany()
  const tenants = await prisma.tenant.findMany()
  const payments = await prisma.payment.findMany()
  
  const backup = {
    date: new Date().toISOString(),
    users,
    properties,
    units,
    tenants,
    payments,
  }
  
  fs.writeFileSync(
    `backup-${Date.now()}.json`,
    JSON.stringify(backup, null, 2)
  )
  
  console.log('Backup completed!')
}

backup()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

## Monitoring

### Recommended Tools

- **Vercel Analytics**: Built-in for Vercel deployments
- **Sentry**: Error tracking
- **LogRocket**: Session replay
- **Uptime Robot**: Uptime monitoring

### Health Check Endpoint

Create `src/app/api/health/route.ts`:

```typescript
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ 
      status: 'healthy',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    return NextResponse.json(
      { status: 'unhealthy', error: 'Database connection failed' },
      { status: 503 }
    )
  }
}
```

## Security Checklist

- [ ] HTTPS enabled (SSL certificate)
- [ ] Environment variables not exposed
- [ ] Strong NEXTAUTH_SECRET generated
- [ ] Database credentials secured
- [ ] CORS configured properly
- [ ] Rate limiting implemented (consider)
- [ ] SQL injection protected (Prisma handles this)
- [ ] XSS protection enabled
- [ ] CSRF protection (NextAuth handles this)

## Performance Optimization

### Database Indexes

Already included in schema:
- Payment status index
- Payment due date index
- Tenant ID index
- Risk score index

### Caching

Consider adding:
- Redis for session storage
- Next.js cache for static pages
- Database query caching

### CDN

Use Vercel's built-in CDN or:
- Cloudflare
- AWS CloudFront
- Fastly

## Troubleshooting

### "Cannot connect to database"
- Check DATABASE_URL is correct
- Verify database is running
- Check firewall rules
- Ensure SSL mode if required

### "NextAuth configuration error"
- Verify NEXTAUTH_URL matches your domain
- Check NEXTAUTH_SECRET is set
- Clear browser cookies

### "Prisma Client not generated"
```bash
npx prisma generate
npm run build
```

### "Migration failed"
```bash
npx prisma migrate reset
npx prisma migrate dev
```

## Scaling Considerations

### When to Scale

- 1000+ users: Consider read replicas
- 10,000+ tenants: Add caching layer
- 100,000+ payments: Optimize queries, add indexes
- High traffic: Use CDN, load balancer

### Scaling Options

1. **Vertical**: Upgrade database plan
2. **Horizontal**: Add read replicas
3. **Caching**: Redis, Memcached
4. **CDN**: Static asset caching
5. **Database**: Connection pooling

## Support

For deployment issues:
- Check [Next.js Deployment Docs](https://nextjs.org/docs/deployment)
- Check [Prisma Deployment Docs](https://www.prisma.io/docs/guides/deployment)
- Check your platform's documentation
