/**
 * Decryption utilities for API responses
 * Automatically decrypt sensitive fields when returning data to clients
 */

import { decrypt } from './encryption'

interface UserResponse {
  id: string
  email?: string
  name: string
  phone?: string | null
  role: string
  createdAt: Date
  updatedAt: Date
}

interface TenantResponse {
  id: string
  fullName: string
  phone: string
  email?: string | null
  idNumber?: string | null
  passportNo?: string | null
  documentType?: string | null
  [key: string]: any
}

interface PropertyResponse {
  id: string
  name: string
  address: string
  type: string
  description?: string | null
  [key: string]: any
}

/**
 * Decrypt sensitive user fields for display
 */
export function decryptUser(user: any): UserResponse {
  return {
    ...user,
    email: user.emailEncrypted ? decrypt(user.emailEncrypted) : user.email,
    phone: user.phoneEncrypted ? decrypt(user.phoneEncrypted) : user.phone,
  }
}

/**
 * Decrypt sensitive tenant fields for display
 */
export function decryptTenant(tenant: any): TenantResponse {
  return {
    ...tenant,
    fullName: tenant.fullNameEncrypted ? decrypt(tenant.fullNameEncrypted) : tenant.fullName,
    phone: tenant.phoneEncrypted ? decrypt(tenant.phoneEncrypted) : tenant.phone,
    email: tenant.emailEncrypted ? decrypt(tenant.emailEncrypted) : tenant.email,
    idNumber: tenant.idNumberEncrypted ? decrypt(tenant.idNumberEncrypted) : tenant.idNumber,
    passportNo: tenant.passportNoEncrypted ? decrypt(tenant.passportNoEncrypted) : tenant.passportNo,
  }
}

/**
 * Decrypt sensitive property fields for display
 */
export function decryptProperty(property: any): PropertyResponse {
  return {
    ...property,
    address: property.addressEncrypted ? decrypt(property.addressEncrypted) : property.address,
  }
}

/**
 * Decrypt array of users
 */
export function decryptUsers(users: any[]): UserResponse[] {
  return users.map(decryptUser)
}

/**
 * Decrypt array of tenants
 */
export function decryptTenants(tenants: any[]): TenantResponse[] {
  return tenants.map(decryptTenant)
}

/**
 * Decrypt array of properties
 */
export function decryptProperties(properties: any[]): PropertyResponse[] {
  return properties.map(decryptProperty)
}

/**
 * Decrypt notification contact info
 */
export function decryptNotification(notification: any) {
  return {
    ...notification,
    recipientEmail: notification.recipientEmailEncrypted 
      ? decrypt(notification.recipientEmailEncrypted) 
      : notification.recipientEmail,
    recipientPhone: notification.recipientPhoneEncrypted 
      ? decrypt(notification.recipientPhoneEncrypted) 
      : notification.recipientPhone,
  }
}

/**
 * Decrypt array of notifications
 */
export function decryptNotifications(notifications: any[]) {
  return notifications.map(decryptNotification)
}

/**
 * Clean up encrypted fields from response (don't send encrypted values to client if not needed)
 */
export function removeEncryptedFields(obj: any): any {
  if (!obj) return obj
  
  const cleaned = { ...obj }
  const fieldsToRemove = [
    'emailEncrypted',
    'phoneEncrypted',
    'fullNameEncrypted',
    'idNumberEncrypted',
    'passportNoEncrypted',
    'addressEncrypted',
    'recipientEmailEncrypted',
    'recipientPhoneEncrypted',
    'emailHash',
    'phoneHash',
    'fullNameHash',
    'idNumberHash',
    'passportNoHash',
  ]
  
  fieldsToRemove.forEach(field => {
    delete cleaned[field]
  })
  
  return cleaned
}
