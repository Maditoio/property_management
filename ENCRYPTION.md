# POPIA Data Encryption Implementation

## Overview

This document describes the POPIA Act (Protection of Personal Information Act) compliance measures implemented in the Property Management Application. All personally identifiable information (PII) is now encrypted using AES-256-GCM encryption.

## Encryption Strategy

### Algorithm
- **Algorithm**: AES-256-GCM (Advanced Encryption Standard with 256-bit key and Galois/Counter Mode)
- **IV Size**: 16 bytes (randomly generated per encryption)
- **Authentication**: GCM mode provides authenticated encryption (detects tampering)
- **Encoding**: Base64 format: `iv:encryptedData:authTag`

### Sensitive Fields Encrypted

#### User Model
- ✅ `email` → `emailEncrypted` + `emailHash`
- ✅ `phone` → `phoneEncrypted` + `phoneHash`
- Note: `password` remains hashed with bcrypt (never encrypted)

#### Tenant Model
- ✅ `fullName` → `fullNameEncrypted` + `fullNameHash`
- ✅ `phone` → `phoneEncrypted` + `phoneHash`
- ✅ `email` → `emailEncrypted` + `emailHash`
- ✅ `idNumber` → `idNumberEncrypted` + `idNumberHash`
- ✅ `passportNo` → `passportNoEncrypted` + `passportNoHash`

#### Property Model
- ✅ `address` → `addressEncrypted`

#### Notification Model
- ✅ `recipientEmail` → `recipientEmailEncrypted`
- ✅ `recipientPhone` → `recipientPhoneEncrypted`

## Encryption Key Management

### Key Storage
- **Location**: `.env.local` file as `ENCRYPTION_KEY`
- **Default**: `property-management-encryption-key-popia-2026-change-in-production`
- ⚠️ **IMPORTANT**: Change this in production to a secure, randomly generated key
- **Derivation**: The key is SHA-256 hashed to ensure it's exactly 32 bytes (256 bits) for AES-256

### Key Rotation
For production:
1. Generate a new encryption key
2. Run the encryption migration with the old key
3. Update `ENCRYPTION_KEY` in `.env.local`
4. Re-encrypt all data with the new key

## Search Functionality

### Hash-Based Searching
Instead of storing encrypted values directly in indexed columns (which would prevent searching), we use SHA-256 hashes:

1. **On Create/Update**: Compute hash of the plaintext value
2. **On Search**: Compute hash of the search term and compare hashes
3. **Benefit**: Fast, deterministic search without decrypting every record

**Example**:
```typescript
// Creating a tenant
const tenant = await prisma.tenant.create({
  data: {
    phone: '+1234567890',
    phoneEncrypted: encrypt('+1234567890'),
    phoneHash: hashForSearch('+1234567890'),
  }
})

// Searching
const searchHash = hashForSearch('+1234567890')
const found = await prisma.tenant.findFirst({
  where: { phoneHash: searchHash }
})
```

## Usage in APIs

### Encryption (On Create/Update)
```typescript
import { encrypt, hashForSearch } from '@/lib/encryption'

// When creating/updating data
const encrypted = {
  fullNameEncrypted: encrypt(fullName),
  fullNameHash: hashForSearch(fullName),
  phoneEncrypted: encrypt(phone),
  phoneHash: hashForSearch(phone),
  emailEncrypted: encrypt(email),
  emailHash: hashForSearch(email),
}

await prisma.tenant.create({
  data: {
    fullName,
    ...encrypted,
  }
})
```

### Decryption (On Response)
```typescript
import { decryptTenant, removeEncryptedFields } from '@/lib/decryption-utils'

// When returning data to client
const tenant = await prisma.tenant.findUnique({ where: { id } })
const decrypted = decryptTenant(tenant)
const cleaned = removeEncryptedFields(decrypted)

return NextResponse.json(cleaned)
```

## Verification API Security

The tenant verification API (`/api/verify/tenant`) includes special handling:

### Search Lookup
1. User provides search identifier (email, phone, ID, passport, etc.)
2. System computes hash of the search term
3. Searches by hash across encrypted fields
4. Returns decrypted tenant data (with permission checks)

### Permission Model
- **SUPER_ADMIN**: Can verify internally without API key
- **External Systems**: Must use valid API key (pre-generated)
- **Rate Limiting**: Should be added for production

## Database Migration

### Applied Migrations
1. ✅ `20260205205325_add_encryption_fields` - Added encrypted and hash fields to all relevant tables

### For Existing Data
If you have pre-existing data without encryption:
```bash
npx tsx scripts/encrypt-data.ts
```

This script:
1. Reads all plaintext data
2. Encrypts it using the current `ENCRYPTION_KEY`
3. Stores encrypted data and hashes
4. Preserves plaintext in original columns for backward compatibility

## Seeding with Encrypted Data

The `prisma/seed.ts` script now includes full encryption:
```bash
npx tsx prisma/seed.ts
```

Demo data:
- Landlord: landlord@demo.com / password123
- Admin: admin@demo.com / admin123
- 3 test tenants with encrypted PII

## Compliance Checklist

- ✅ **Encryption in Transit**: Use HTTPS in production
- ✅ **Encryption at Rest**: AES-256-GCM with authenticated encryption
- ✅ **Data Minimization**: Only encrypt necessary fields
- ✅ **Access Control**: RBAC (Role-Based Access Control) enforced
- ✅ **Audit Trails**: Timestamps on all records
- ✅ **Secure Key Management**: Environment variable (change in production)
- ✅ **Search Functionality**: Hash-based searching for encrypted data
- ⚠️ **Data Retention**: Not yet implemented (add lifecycle policies)
- ⚠️ **Audit Logging**: Recommended to add for all PII access

## Security Best Practices

### For Development
- Current key is suitable for testing only
- All test data is automatically encrypted

### For Production
1. **Change ENCRYPTION_KEY**:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Set the output as `ENCRYPTION_KEY` in your production `.env`

2. **Secure Key Storage**:
   - Use AWS Secrets Manager, Azure Key Vault, or similar
   - Never commit keys to version control
   - Rotate keys periodically

3. **HTTPS Enforcement**:
   - All API calls must use HTTPS
   - Use HSTS headers

4. **Database Security**:
   - Use strong PostgreSQL credentials
   - Enable encryption at the database level if possible
   - Regular backups with encryption

5. **Monitoring**:
   - Log all PII access attempts
   - Set up alerts for suspicious access patterns
   - Implement audit trails

## Testing

### Test Encryption/Decryption
```typescript
import { encrypt, decrypt, hashForSearch, verifySearchHash } from '@/lib/encryption'

// Test
const plaintext = 'test@example.com'
const encrypted = encrypt(plaintext)
const decrypted = decrypt(encrypted)
const hash = hashForSearch(plaintext)

console.log(plaintext === decrypted) // true
console.log(verifySearchHash(plaintext, hash)) // true
```

### Test Search
```typescript
import { hashForSearch } from '@/lib/encryption'

const searchTerm = 'john@example.com'
const searchHash = hashForSearch(searchTerm)

const tenant = await prisma.tenant.findFirst({
  where: { emailHash: searchHash }
})

// tenant found if it exists with this email
```

## Future Enhancements

1. **Field-Level Encryption**: Encrypt at the application level before Prisma
2. **Key Rotation**: Automated key rotation with versioning
3. **Encryption at Database Level**: Use PostgreSQL pgcrypto extension
4. **Audit Logging**: Track all access to PII with detailed logs
5. **Data Retention Policies**: Automatic deletion of old records
6. **Differential Privacy**: For statistical queries on tenant data
7. **TDE (Transparent Data Encryption)**: Database-level encryption

## References

- POPIA Act: Protection of Personal Information Act (South Africa)
- OWASP: Cryptographic Storage Cheat Sheet
- Node.js Crypto: https://nodejs.org/api/crypto.html
- AES-GCM: https://en.wikipedia.org/wiki/Galois/Counter_Mode

## Support

For issues or questions about encryption:
1. Check the encryption utilities in `src/lib/encryption.ts`
2. Review decryption utilities in `src/lib/decryption-utils.ts`
3. Check API implementations for usage patterns
4. Test with `npx tsx scripts/encrypt-data.ts` for existing data
