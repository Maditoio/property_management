'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { 
  Key, 
  CheckCircle, 
  X, 
  Copy, 
  Book, 
  AlertTriangle,
  Clock,
  Calendar
} from 'lucide-react'

interface ApiKey {
  id: string
  name: string
  key: string
  isActive: boolean
  lastUsedAt: string | null
  expiresAt: string | null
  createdAt: string
}

export default function ApiKeysPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyExpiry, setNewKeyExpiry] = useState('')
  const [createdKey, setCreatedKey] = useState<string | null>(null)

  // Check if user is SUPER_ADMIN
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && (session?.user as any)?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  useEffect(() => {
    if ((session?.user as any)?.role === 'SUPER_ADMIN') {
      fetchApiKeys()
    }
  }, [session])

  const fetchApiKeys = async () => {
    try {
      const response = await fetch('/api/verify/keys', {
        cache: 'no-store',
      })
      const data = await response.json()
      setApiKeys(data.apiKeys || [])
    } catch (error) {
      console.error('Error fetching API keys:', error)
    } finally {
      setLoading(false)
    }
  }

  const createApiKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKeyName.trim()) return

    try {
      const response = await fetch('/api/verify/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newKeyName,
          expiresInDays: newKeyExpiry ? parseInt(newKeyExpiry) : null,
        }),
      })

      const data = await response.json()
      
      if (data.success) {
        setCreatedKey(data.apiKey.key)
        setNewKeyName('')
        setNewKeyExpiry('')
        fetchApiKeys()
      }
    } catch (error) {
      console.error('Error creating API key:', error)
    }
  }

  const revokeApiKey = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this API key?')) return

    try {
      const response = await fetch(`/api/verify/keys/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchApiKeys()
      }
    } catch (error) {
      console.error('Error revoking API key:', error)
    }
  }

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto p-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if ((session.user as any)?.role !== 'SUPER_ADMIN') {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">API Key Management</h1>
          <p className="text-base text-gray-600 mt-2">
            Generate and manage API keys for third-party integration
          </p>
        </div>

        <Card>
          {/* Create new API key form */}
          <div className="mb-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Key size={20} />
              Create New API Key
            </h3>
            <form onSubmit={createApiKey} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Input
                    label="Key Name"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="e.g., Production API, Staging Environment"
                    required
                  />
                </div>
                <div>
                  <Input
                    label="Expires In (Days)"
                    type="number"
                    value={newKeyExpiry}
                    onChange={(e) => setNewKeyExpiry(e.target.value)}
                    placeholder="Leave empty for no expiry"
                  />
                </div>
              </div>
              <Button type="submit" className="flex items-center gap-2">
                <Key size={16} />
                Generate API Key
              </Button>
            </form>
          </div>

          {/* Show newly created key */}
          {createdKey && (
            <div className="mb-8 p-6 bg-green-50 border border-green-300 rounded-lg">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-lg font-semibold text-green-800 mb-1 flex items-center gap-2">
                    <CheckCircle size={20} />
                    API Key Created Successfully
                  </p>
                  <p className="text-sm text-green-700">
                    Save this key securely - you won't be able to see it again!
                  </p>
                </div>
                <button
                  onClick={() => setCreatedKey(null)}
                  className="text-green-600 hover:text-green-800"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="bg-white p-4 rounded border border-green-400 font-mono text-sm break-all mb-3">
                {createdKey}
              </div>
              <Button
                onClick={() => {
                  navigator.clipboard.writeText(createdKey)
                  alert('API key copied to clipboard!')
                }}
                className="bg-green-600 hover:bg-green-700 flex items-center gap-2"
              >
                <Copy size={16} />
                Copy to Clipboard
              </Button>
            </div>
          )}

          {/* API Keys List */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your API Keys</h3>
            <div className="space-y-3">
              {loading ? (
                <div className="text-center py-8">
                  <p className="text-base text-gray-500">Loading API keys...</p>
                </div>
              ) : apiKeys.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                  <AlertTriangle className="mx-auto mb-2 text-gray-400" size={32} />
                  <p className="text-base text-gray-500 mb-2">No API keys yet</p>
                  <p className="text-sm text-gray-400">Create one above to get started</p>
                </div>
              ) : (
                apiKeys.map((key) => (
                  <div
                    key={key.id}
                    className="flex items-center justify-between p-5 bg-white border border-gray-200 rounded-lg hover:border-blue-300 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold text-base text-gray-900">{key.name}</h4>
                        {key.isActive ? (
                          <span className="px-2 py-1 text-xs font-semibold bg-green-100 text-green-700 rounded-full">
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-semibold bg-red-100 text-red-700 rounded-full">
                            Revoked
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 font-mono bg-gray-50 px-3 py-2 rounded border">
                        {key.key}
                      </p>
                      <div className="flex gap-4 text-sm text-gray-500 mt-3">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          Created: <span className="font-medium">{new Date(key.createdAt).toLocaleDateString()}</span>
                        </span>
                        {key.lastUsedAt && (
                          <span className="flex items-center gap-1">
                            <Clock size={14} />
                            Last used: <span className="font-medium">{new Date(key.lastUsedAt).toLocaleDateString()}</span>
                          </span>
                        )}
                        {key.expiresAt && (
                          <span className="flex items-center gap-1">
                            <AlertTriangle size={14} />
                            Expires: <span className="font-medium">{new Date(key.expiresAt).toLocaleDateString()}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    {key.isActive && (
                      <Button
                        onClick={() => revokeApiKey(key.id)}
                        className="ml-4 bg-red-600 hover:bg-red-700"
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* API Documentation */}
          <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-base text-gray-900 mb-3 flex items-center gap-2">
              <Book size={18} />
              API Usage Guide
            </h3>
            <p className="text-sm text-gray-700 mb-4">
              Use your API key to verify tenants from external systems:
            </p>
            <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm overflow-x-auto">
              <div className="mb-3">
                <span className="text-blue-400">GET</span>{' '}
                <span className="text-yellow-300">https://your-domain.com/api/verify/tenant</span>
              </div>
              <div className="text-gray-400 mb-3">
                Query Parameters: ?search=PASSPORT_OR_ID&type=passport
              </div>
              <div className="text-gray-400">
                Headers: <span className="text-white">x-api-key: YOUR_API_KEY</span>
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-3">
              See <a href="/VERIFICATION_API.md" className="text-blue-600 hover:underline font-medium">VERIFICATION_API.md</a> for complete documentation
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}
