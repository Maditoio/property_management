# Tenant Verification API Documentation

## Overview

The Tenant Verification System allows landlords and third-party systems to verify tenant payment histories and rental qualifications. This API provides secure access to tenant payment data, credit scores, and recommendations for rental applications.

## Base URL

```
Production: https://your-domain.com/api
Development: http://localhost:3000/api
```

## Authentication

All verification API endpoints require API key authentication. Include your API key in the request header:

```
x-api-key: pm_live_your_api_key_here
```

### Getting an API Key

1. Log in to your landlord dashboard
2. Navigate to the **Verification** page
3. Create a new API key by providing a name and optional expiration period
4. **Copy and save your API key immediately** - it will only be shown once!

### API Key Format

```
pm_live_[random_string]
```

## Endpoints

### 1. Verify Tenant

Search for a tenant and retrieve their verification report.

**Endpoint:** `GET /api/verify/tenant`

**Query Parameters:**
- `search` (required): Tenant identifier (ID number, passport, email, phone, or verification code)
- `type` (optional): Document type filter (`passport`, `national_id`, `drivers_license`, `other`)

**Example Requests:**

```bash
# Search by passport number
curl -X GET "https://your-domain.com/api/verify/tenant?search=A12345678&type=passport" \
  -H "x-api-key: pm_live_your_api_key_here"

# Search by email
curl -X GET "https://your-domain.com/api/verify/tenant?search=john@example.com" \
  -H "x-api-key: pm_live_your_api_key_here"

# Search by verification code
curl -X GET "https://your-domain.com/api/verify/tenant?search=TEN-ABC123" \
  -H "x-api-key: pm_live_your_api_key_here"
```

**Success Response (200 OK):**

```json
{
  "success": true,
  "verified": true,
  "data": {
    "verificationCode": "TEN-ABC123",
    "tenant": {
      "fullName": "John Doe",
      "documentType": "passport",
      "verifiedSince": "2024-01-15T10:30:00.000Z",
      "currentStatus": "ACTIVE",
      "leaseHistory": {
        "currentLeaseStart": "2024-01-15T00:00:00.000Z",
        "currentLeaseEnd": "2025-01-15T00:00:00.000Z",
        "tenancyMonths": 12
      }
    },
    "paymentHistory": {
      "totalRecords": 12,
      "onTimePayments": 11,
      "latePayments": 1,
      "unpaidPayments": 0,
      "onTimeRate": 91.7,
      "lateRate": 8.3,
      "averageDaysLate": 3.5,
      "paymentFrequency": "MONTHLY"
    },
    "recentPerformance": {
      "last6MonthsOnTimeRate": 100.0,
      "last6MonthsLateCount": 0,
      "trend": "IMPROVING"
    },
    "score": {
      "overallScore": 87,
      "riskScore": 15,
      "riskLevel": "LOW",
      "lastCalculated": "2025-02-05T20:00:00.000Z"
    },
    "recommendation": "HIGHLY_RECOMMENDED",
    "verifiedBy": {
      "landlord": "Property Manager Name",
      "verificationDate": "2025-02-05T21:00:00.000Z"
    }
  }
}
```

**Error Responses:**

```json
// 401 Unauthorized - Missing or invalid API key
{
  "error": "API key required"
}

// 404 Not Found - Tenant not found or verification disabled
{
  "error": "Tenant not found or verification not enabled"
}

// 400 Bad Request - Missing search parameter
{
  "error": "Search parameter required"
}

// 500 Internal Server Error
{
  "error": "Verification failed"
}
```

## Response Fields Explained

### Recommendation Levels

- `HIGHLY_RECOMMENDED`: On-time rate ≥ 95%, late rate ≤ 5%
- `RECOMMENDED`: On-time rate ≥ 85%, late rate ≤ 15%
- `ACCEPTABLE_WITH_CAUTION`: On-time rate ≥ 70%, late rate ≤ 30%
- `HIGH_RISK`: On-time rate ≥ 50%
- `NOT_RECOMMENDED`: On-time rate < 50%

### Risk Levels

- `LOW`: Risk score ≤ 20 (Excellent payment history)
- `MODERATE`: Risk score 21-40 (Good payment history with minor issues)
- `HIGH`: Risk score 41-60 (Multiple late payments)
- `VERY_HIGH`: Risk score > 60 (Frequent late/unpaid payments)

### Performance Trends

- `IMPROVING`: Recent 6-month performance is better than overall history
- `STABLE`: Recent performance matches overall history
- `DECLINING`: Recent performance is worse than overall history

### Payment Frequency

- `MONTHLY`: Rent paid every month
- `QUARTERLY`: Rent paid every 3 months
- `SEMI_ANNUALLY`: Rent paid every 6 months
- `ANNUALLY`: Rent paid every 12 months
- `BIANNUALLY`: Rent paid every 24 months

## Rate Limiting

- **Rate Limit:** 100 requests per hour per API key
- **Quota:** Unlimited verifications for active landlords
- Rate limit headers are included in responses:
  - `X-RateLimit-Limit`: Total requests allowed per hour
  - `X-RateLimit-Remaining`: Requests remaining
  - `X-RateLimit-Reset`: Time when the limit resets (Unix timestamp)

## Security Best Practices

1. **Keep API Keys Secret:** Never commit API keys to version control or share them publicly
2. **Use HTTPS:** Always use HTTPS in production to encrypt API requests
3. **Rotate Keys Regularly:** Generate new API keys periodically and revoke old ones
4. **Set Expiration:** Use API key expiration dates for temporary integrations
5. **Monitor Usage:** Check the "Last Used" timestamp on your API keys regularly
6. **Revoke Compromised Keys:** Immediately revoke any API key that may have been exposed

## Integration Examples

### JavaScript/Node.js

```javascript
const verifyTenant = async (searchTerm, apiKey) => {
  try {
    const response = await fetch(
      `https://your-domain.com/api/verify/tenant?search=${encodeURIComponent(searchTerm)}`,
      {
        headers: {
          'x-api-key': apiKey,
        },
      }
    )
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Verification failed')
    }
    
    const data = await response.json()
    return data.data
  } catch (error) {
    console.error('Verification error:', error)
    throw error
  }
}

// Usage
const tenant = await verifyTenant('john@example.com', 'pm_live_your_api_key')
console.log(`Recommendation: ${tenant.recommendation}`)
console.log(`On-time rate: ${tenant.paymentHistory.onTimeRate}%`)
```

### Python

```python
import requests

def verify_tenant(search_term, api_key):
    url = "https://your-domain.com/api/verify/tenant"
    headers = {"x-api-key": api_key}
    params = {"search": search_term}
    
    response = requests.get(url, headers=headers, params=params)
    
    if response.status_code == 200:
        data = response.json()
        return data["data"]
    else:
        raise Exception(f"Verification failed: {response.json().get('error')}")

# Usage
tenant = verify_tenant("john@example.com", "pm_live_your_api_key")
print(f"Recommendation: {tenant['recommendation']}")
print(f"On-time rate: {tenant['paymentHistory']['onTimeRate']}%")
```

### PHP

```php
<?php
function verifyTenant($searchTerm, $apiKey) {
    $url = "https://your-domain.com/api/verify/tenant?search=" . urlencode($searchTerm);
    
    $options = [
        "http" => [
            "header" => "x-api-key: $apiKey\r\n"
        ]
    ];
    
    $context = stream_context_create($options);
    $response = file_get_contents($url, false, $context);
    
    if ($response === FALSE) {
        throw new Exception("Verification failed");
    }
    
    $data = json_decode($response, true);
    return $data["data"];
}

// Usage
$tenant = verifyTenant("john@example.com", "pm_live_your_api_key");
echo "Recommendation: " . $tenant["recommendation"] . "\n";
echo "On-time rate: " . $tenant["paymentHistory"]["onTimeRate"] . "%\n";
?>
```

## Webhooks (Coming Soon)

Future versions will support webhooks to notify you when:
- A tenant's payment status changes
- A new payment is recorded
- A tenant's risk score is recalculated

## Support

For API support, contact:
- Email: api-support@your-domain.com
- Documentation: https://your-domain.com/docs/api

## Changelog

### v1.0.0 (2025-02-05)
- Initial release
- Tenant verification by ID, passport, email, phone, verification code
- Payment history and statistics
- Risk scoring and recommendations
- API key authentication
- Multi-document type support
