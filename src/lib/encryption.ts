import crypto from 'crypto'

// Generate a key from the encryption key in .env
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-insecure-key-change-in-production'

// Ensure key is 32 bytes for AES-256
const getKey = (): Buffer => {
  const hash = crypto.createHash('sha256')
  hash.update(ENCRYPTION_KEY)
  return hash.digest()
}

// IV should be 16 bytes for AES
const ALGORITHM = 'aes-256-gcm'

/**
 * Encrypts a string value
 * @param value - The plain text value to encrypt
 * @returns Encrypted value as base64 string in format: iv:encryptedData:authTag
 */
export function encrypt(value: string | null | undefined): string {
  if (!value) return ''

  try {
    const iv = crypto.randomBytes(16)
    const key = getKey()
    
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
    let encrypted = cipher.update(value, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    
    const authTag = cipher.getAuthTag()
    
    // Return IV:encrypted:authTag as base64
    return `${iv.toString('hex')}:${encrypted}:${authTag.toString('hex')}`
  } catch (error) {
    console.error('Encryption error:', error)
    throw new Error('Failed to encrypt value')
  }
}

/**
 * Decrypts an encrypted value
 * @param encryptedValue - The encrypted value in format: iv:encryptedData:authTag
 * @returns The decrypted plain text value
 */
export function decrypt(encryptedValue: string | null | undefined): string {
  if (!encryptedValue || encryptedValue === '') return ''

  try {
    const parts = encryptedValue.split(':')
    if (parts.length !== 3) {
      console.warn('Invalid encrypted format')
      return encryptedValue // Return as-is if format is wrong (for backward compatibility)
    }

    const iv = Buffer.from(parts[0], 'hex')
    const encrypted = parts[1]
    const authTag = Buffer.from(parts[2], 'hex')
    
    const key = getKey()
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
    decipher.setAuthTag(authTag)
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  } catch (error) {
    console.error('Decryption error:', error)
    throw new Error('Failed to decrypt value')
  }
}

/**
 * Hash a value for searching encrypted data
 * (for fields that need to be searchable)
 * @param value - The plain text value to hash
 * @returns SHA256 hash as hex
 */
export function hashForSearch(value: string | null | undefined): string {
  if (!value) return ''
  
  try {
    return crypto.createHash('sha256').update(value).digest('hex')
  } catch (error) {
    console.error('Hash error:', error)
    throw new Error('Failed to hash value')
  }
}

/**
 * Verify a plain value against a search hash
 * @param plainValue - The plain text value to verify
 * @param hash - The hash to verify against
 * @returns true if they match
 */
export function verifySearchHash(plainValue: string | null | undefined, hash: string): boolean {
  if (!plainValue) return !hash
  try {
    return hashForSearch(plainValue) === hash
  } catch {
    return false
  }
}
