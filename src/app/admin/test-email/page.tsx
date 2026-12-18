"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Navigation from "@/components/Navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function TestEmailPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/email/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setResult({ success: true, message: data.message });
        setEmail("");
      } else {
        setResult({ success: false, message: data.error || "Failed to send test email" });
      }
    } catch (error) {
      setResult({ success: false, message: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
            Test Email System
          </h1>
          <p className="text-gray-600 mt-2">
            Send a test payment confirmation email to verify your Resend configuration
          </p>
        </div>

        <Card>
          <form onSubmit={handleSendTest} className="space-y-4">
            <div>
              <Input
                label="Recipient Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="test@example.com"
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                A test payment confirmation email will be sent to this address
              </p>
            </div>

            {result && (
              <div
                className={`p-4 rounded-lg ${
                  result.success
                    ? "bg-green-50 border border-green-200 text-green-800"
                    : "bg-red-50 border border-red-200 text-red-800"
                }`}
              >
                <p className="font-semibold">{result.success ? "✅ Success!" : "❌ Error"}</p>
                <p className="text-sm mt-1">{result.message}</p>
              </div>
            )}

            <div className="flex gap-3">
              <Button type="submit" disabled={loading}>
                {loading ? "Sending..." : "📧 Send Test Email"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </form>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-900 font-semibold mb-2">📋 Test Details:</p>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Tenant: Test Tenant</li>
              <li>• Property: Test Property</li>
              <li>• Unit: Unit 101</li>
              <li>• Amount: $1,500.00</li>
              <li>• Type: Rent Payment</li>
              <li>• Date: Today</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
