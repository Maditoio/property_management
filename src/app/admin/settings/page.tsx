'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Navigation from '@/components/Navigation'

interface WhatsAppConfig {
  provider: 'twilio' | 'wati' | 'gupshup' | 'meta'
  accountSid: string
  authToken: string
  fromNumber: string
  apiKey: string
  apiUrl: string
  phoneNumberId: string
  accessToken: string
}

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  
  const [config, setConfig] = useState<WhatsAppConfig>({
    provider: 'twilio',
    accountSid: '',
    authToken: '',
    fromNumber: '',
    apiKey: '',
    apiUrl: '',
    phoneNumberId: '',
    accessToken: '',
  })

  const userRole = (session?.user as { role?: 'SUPER_ADMIN' | 'LANDLORD' })?.role

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (status === 'authenticated' && userRole !== 'SUPER_ADMIN') {
      router.push('/dashboard')
    } else if (status === 'authenticated') {
      fetchSettings()
    }
  }, [status, userRole, router])

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings/whatsapp')
      if (res.ok) {
        const data = await res.json()
        setConfig(data)
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)

    try {
      const res = await fetch('/api/admin/settings/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })

      const data = await res.json()

      if (res.ok) {
        setMessage({ type: 'success', text: 'Settings saved successfully!' })
      } else {
        setMessage({ type: 'error', text: data.error || 'Failed to save settings' })
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'An error occurred while saving' })
    } finally {
      setSaving(false)
    }
  }

  const handleTestMessage = async () => {
    setMessage({ type: 'success', text: 'Test feature coming soon!' })
  }

  if (loading || status === 'loading') {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent mb-2">
            WhatsApp Settings
          </h1>
          <p className="text-gray-600">Configure WhatsApp API for tenant notifications</p>
        </div>

        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === 'success'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Provider Selection</h2>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              WhatsApp Provider
            </label>
            <select
              value={config.provider}
              onChange={(e) => setConfig({ ...config, provider: e.target.value as any })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="twilio">Twilio (Recommended for beginners)</option>
              <option value="wati">WATI</option>
              <option value="gupshup">Gupshup</option>
              <option value="meta">Meta WhatsApp Business API</option>
            </select>
            <p className="text-sm text-gray-500 mt-2">
              {config.provider === 'twilio' && 'Easiest to set up. Sign up at twilio.com'}
              {config.provider === 'wati' && 'Good for teams. Sign up at wati.io'}
              {config.provider === 'gupshup' && 'High volume messaging. Sign up at gupshup.io'}
              {config.provider === 'meta' && 'Official Meta API. Requires Facebook Business account'}
            </p>
          </div>

          {/* Twilio Fields */}
          {config.provider === 'twilio' && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account SID
                </label>
                <input
                  type="text"
                  value={config.accountSid}
                  onChange={(e) => setConfig({ ...config, accountSid: e.target.value })}
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Find in your Twilio Console</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Auth Token
                </label>
                <input
                  type="password"
                  value={config.authToken}
                  onChange={(e) => setConfig({ ...config, authToken: e.target.value })}
                  placeholder="••••••••••••••••••••••••••••••••"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your Twilio Auth Token (keep secret)</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  WhatsApp From Number
                </label>
                <input
                  type="text"
                  value={config.fromNumber}
                  onChange={(e) => setConfig({ ...config, fromNumber: e.target.value })}
                  placeholder="+14155238886"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your Twilio WhatsApp-enabled number</p>
              </div>
            </>
          )}

          {/* WATI Fields */}
          {config.provider === 'wati' && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={config.apiKey}
                  onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                  placeholder="••••••••••••••••••••••••••••••••"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your WATI API Key</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API URL
                </label>
                <input
                  type="text"
                  value={config.apiUrl}
                  onChange={(e) => setConfig({ ...config, apiUrl: e.target.value })}
                  placeholder="https://live-server-123456.wati.io"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your WATI instance URL</p>
              </div>
            </>
          )}

          {/* Gupshup Fields */}
          {config.provider === 'gupshup' && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={config.apiKey}
                  onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                  placeholder="••••••••••••••••••••••••••••••••"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your Gupshup API Key</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  App Name / From Number
                </label>
                <input
                  type="text"
                  value={config.fromNumber}
                  onChange={(e) => setConfig({ ...config, fromNumber: e.target.value })}
                  placeholder="YourAppName"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your Gupshup App Name</p>
              </div>
            </>
          )}

          {/* Meta/Facebook Fields */}
          {config.provider === 'meta' && (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Access Token
                </label>
                <input
                  type="password"
                  value={config.accessToken}
                  onChange={(e) => setConfig({ ...config, accessToken: e.target.value })}
                  placeholder="••••••••••••••••••••••••••••••••"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your WhatsApp Business API Access Token</p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number ID
                </label>
                <input
                  type="text"
                  value={config.phoneNumberId}
                  onChange={(e) => setConfig({ ...config, phoneNumberId: e.target.value })}
                  placeholder="123456789012345"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Your WhatsApp Business Phone Number ID</p>
              </div>
            </>
          )}
        </div>

        {/* Setup Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
          <h3 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Quick Setup Guide
          </h3>
          <div className="text-sm text-blue-800 space-y-2">
            {config.provider === 'twilio' && (
              <>
                <p>1. Create account at <a href="https://www.twilio.com/try-twilio" target="_blank" rel="noopener noreferrer" className="underline font-medium">twilio.com</a></p>
                <p>2. Go to Console → Account → API Keys & Tokens</p>
                <p>3. Copy your Account SID and Auth Token</p>
                <p>4. Go to Messaging → Try it out → Send a WhatsApp message</p>
                <p>5. Get your WhatsApp Sandbox number or request a production number</p>
              </>
            )}
            {config.provider === 'wati' && (
              <>
                <p>1. Sign up at <a href="https://www.wati.io" target="_blank" rel="noopener noreferrer" className="underline font-medium">wati.io</a></p>
                <p>2. Connect your WhatsApp Business number</p>
                <p>3. Go to Settings → API</p>
                <p>4. Copy your API Key and Instance URL</p>
              </>
            )}
            {config.provider === 'gupshup' && (
              <>
                <p>1. Register at <a href="https://www.gupshup.io" target="_blank" rel="noopener noreferrer" className="underline font-medium">gupshup.io</a></p>
                <p>2. Create a WhatsApp app</p>
                <p>3. Get your API key from the dashboard</p>
                <p>4. Note your app name for the From field</p>
              </>
            )}
            {config.provider === 'meta' && (
              <>
                <p>1. Create a <a href="https://business.facebook.com" target="_blank" rel="noopener noreferrer" className="underline font-medium">Facebook Business Account</a></p>
                <p>2. Set up WhatsApp Business API at <a href="https://developers.facebook.com/docs/whatsapp" target="_blank" rel="noopener noreferrer" className="underline font-medium">developers.facebook.com</a></p>
                <p>3. Get your Phone Number ID and Access Token</p>
                <p>4. Complete business verification process</p>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 bg-gradient-to-r from-red-600 to-pink-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-red-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          
          <button
            onClick={handleTestMessage}
            className="px-6 py-3 border-2 border-red-600 text-red-600 rounded-lg font-semibold hover:bg-red-50 transition-all"
          >
            Test Connection
          </button>
        </div>

        {/* Documentation Link */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>📱 WhatsApp notifications will be sent to tenants who have WhatsApp enabled in their profile.</p>
          <p className="mt-2">Need help? Check out our <a href="#" className="text-red-600 hover:underline">documentation</a>.</p>
        </div>
      </div>
    </div>
  )
}
