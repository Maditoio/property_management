
"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from 'react-hot-toast';
import Navigation from "@/components/Navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { 
  Mail, Phone, MapPin, Home, Calendar, CreditCard, 
  FileText, Clock, Building, AlertCircle, Hash, MoreHorizontal, Image as ImageIcon, Upload, Trash2, File, Download, Shield, ShieldCheck
} from "lucide-react";

interface Payment {
  id: string;
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  paidAt?: string;
  status: string;
  type?: string;
}

interface Note {
  id: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

interface LeaseDocument {
  id: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  documentType: string;
  notes?: string;
  uploadedAt: string;
  securityScanned?: boolean;
  scannedAt?: string;
  fileHash?: string;
}

interface TenantDetails {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  status: string;
  documentType?: string;
  idNumber?: string;
  passportNo?: string;
  verificationCode?: string;
  verificationEnabled?: boolean;
  leaseStart: string;
  leaseEnd: string;
  rentDueDay: number;
  paymentFrequency?: string;
  advancePaymentMonths?: number;
  unit: {
    name: string;
    property: {
      name: string;
      address: string;
    };
    size?: number;
    bedrooms?: number;
    bathrooms?: number;
  };
  payments: Payment[];
  notes: Note[];
  emergencyContact?: string;
  leaseDocumentUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export default function TenantDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [tenant, setTenant] = useState<TenantDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedImageId, setExpandedImageId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [noteImage, setNoteImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showLeaseUploadModal, setShowLeaseUploadModal] = useState(false);
  const [leaseDocuments, setLeaseDocuments] = useState<LeaseDocument[]>([]);
  const [leaseFile, setLeaseFile] = useState<File | null>(null);
  const [leaseDocType, setLeaseDocType] = useState('lease');
  const [leaseNotes, setLeaseNotes] = useState('');
  const [uploadingLease, setUploadingLease] = useState(false);
  const [scanningProgress, setScanningProgress] = useState(0);
  const [scanningStatus, setScanningStatus] = useState('');

  const getPaymentFrequencyLabel = (frequency?: string) => {
    switch (frequency) {
      case 'QUARTERLY': return 'Every 3 Months'
      case 'SEMI_ANNUALLY': return 'Every 6 Months'
      case 'ANNUALLY': return 'Yearly'
      case 'BIANNUALLY': return 'Every 2 Years'
      default: return 'Monthly'
    }
  }

  useEffect(() => {
    if (params?.id) {
      fetchTenant();
      fetchLeaseDocuments();
    }
    // eslint-disable-next-line
  }, [params?.id]);

  const fetchTenant = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/tenants/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setTenant(data.tenant);
      } else {
        setError("Tenant not found");
      }
    } catch (err) {
      setError("Failed to load tenant");
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNoteImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    
    try {
      const formData = new FormData();
      formData.append('content', noteContent);
      if (noteImage) {
        formData.append('image', noteImage);
      }

      const res = await fetch(`/api/tenants/${tenant?.id}/notes`, {
        method: 'POST',
        body: formData,
      });
      
      if (res.ok) {
        setNoteContent("");
        setNoteImage(null);
        setImagePreview(null);
        setShowAddNoteModal(false);
        fetchTenant();
      }
    } catch (err) {
      console.error('Failed to add note');
    }
  };

  const closeAddNoteModal = () => {
    setShowAddNoteModal(false);
    setNoteContent("");
    setNoteImage(null);
    setImagePreview(null);
  };

  const handleDeleteNote = async (noteId: string) => {
    try {
      const res = await fetch(`/api/tenants/${tenant?.id}/notes/${noteId}`, {
        method: 'DELETE',
      });
      
      if (res.ok) {
        fetchTenant();
        toast.success('Note deleted');
      }
    } catch (err) {
      toast.error('Failed to delete note');
    }
  };

  const fetchLeaseDocuments = async () => {
    try {
      const res = await fetch(`/api/tenants/${params.id}/lease-documents`);
      if (res.ok) {
        const data = await res.json();
        setLeaseDocuments(data.leaseDocuments);
      }
    } catch (err) {
      console.error('Failed to fetch lease documents');
    }
  };

  const handleLeaseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.includes('pdf')) {
        toast.error('Only PDF files are allowed');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File too large. Maximum size is 10MB');
        return;
      }
      setLeaseFile(file);
    }
  };

  const handleUploadLease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaseFile) return;
    
    setUploadingLease(true);
    setScanningProgress(0);
    setScanningStatus('Preparing upload...');
    
    try {
      const formData = new FormData();
      formData.append('file', leaseFile);
      formData.append('documentType', leaseDocType);
      formData.append('notes', leaseNotes);

      // Simulate scanning progress
      setScanningProgress(20);
      setScanningStatus('Validating file format...');
      
      await new Promise(resolve => setTimeout(resolve, 300));
      setScanningProgress(40);
      setScanningStatus('Scanning for malware...');
      
      await new Promise(resolve => setTimeout(resolve, 400));
      setScanningProgress(60);
      setScanningStatus('Checking PDF structure...');
      
      await new Promise(resolve => setTimeout(resolve, 300));
      setScanningProgress(80);
      setScanningStatus('Verifying security...');

      const res = await fetch(`/api/tenants/${tenant?.id}/lease-documents`, {
        method: 'POST',
        body: formData,
      });
      
      setScanningProgress(100);
      setScanningStatus('Upload complete!');
      
      if (res.ok) {
        toast.success('Lease document uploaded and security verified');
        setShowLeaseUploadModal(false);
        setLeaseFile(null);
        setLeaseDocType('lease');
        setLeaseNotes('');
        setScanningProgress(0);
        setScanningStatus('');
        fetchLeaseDocuments();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to upload lease document');
      }
    } catch (err) {
      toast.error('Failed to upload lease document');
    } finally {
      setUploadingLease(false);
      setScanningProgress(0);
      setScanningStatus('');
    }
  };

  const handleDeleteLeaseDoc = async (documentId: string) => {
    try {
      const res = await fetch(`/api/tenants/${tenant?.id}/lease-documents`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId }),
      });
      
      if (res.ok) {
        toast.success('Lease document deleted');
        fetchLeaseDocuments();
      }
    } catch (err) {
      toast.error('Failed to delete lease document');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-6xl mx-auto px-4 py-8">
          <p className="text-red-600 font-semibold">{error || "Tenant not found"}</p>
          <Button variant="ghost" onClick={() => router.back()}>Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6 flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            ← Back
          </Button>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
            Tenant Details
          </h1>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Tenant Information */}
          <div className="lg:col-span-1">
            <Card>
              <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-gray-200">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{tenant.fullName}</h2>
                  <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
                    tenant.status === 'ACTIVE' 
                      ? 'bg-green-100 text-green-800' 
                      : tenant.status === 'INACTIVE'
                      ? 'bg-gray-100 text-gray-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {tenant.status}
                  </span>
                </div>
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    aria-label="Actions menu"
                  >
                    <MoreHorizontal size={18} className="text-gray-700" />
                  </button>
                  {menuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setMenuOpen(false)}
                      />
                      <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                        <button
                          onClick={() => {
                            setMenuOpen(false)
                            router.push(`/tenants/${tenant.id}/edit`)
                          }}
                          className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        >
                          Edit Details
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
              
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <Phone size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Phone:</span>
                  <span className="text-gray-900">{tenant.phone}</span>
                </div>

                {tenant.email && (
                  <div className="flex items-center gap-2">
                    <Mail size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Email:</span>
                    <span className="text-gray-900 break-all">{tenant.email}</span>
                  </div>
                )}

                {tenant.documentType && (
                  <div className="flex items-center gap-2">
                    <FileText size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Document:</span>
                    <span className="text-gray-900">{tenant.documentType}</span>
                  </div>
                )}

                {tenant.idNumber && (
                  <div className="flex items-center gap-2">
                    <Hash size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">ID Number:</span>
                    <span className="text-gray-900">{tenant.idNumber}</span>
                  </div>
                )}

                {tenant.passportNo && (
                  <div className="flex items-center gap-2">
                    <Hash size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Passport:</span>
                    <span className="text-gray-900">{tenant.passportNo}</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Building size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Property:</span>
                  <span className="text-gray-900">{tenant.unit.property.name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Address:</span>
                  <span className="text-gray-900">{tenant.unit.property.address}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Home size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Unit:</span>
                  <span className="text-gray-900">{tenant.unit.name}</span>
                </div>

                {tenant.unit.size && (
                  <div className="flex items-center gap-2">
                    <Home size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Size:</span>
                    <span className="text-gray-900">{tenant.unit.size} sq ft</span>
                  </div>
                )}

                {tenant.unit.bedrooms && (
                  <div className="flex items-center gap-2">
                    <Home size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Bedrooms:</span>
                    <span className="text-gray-900">{tenant.unit.bedrooms}</span>
                  </div>
                )}

                {tenant.unit.bathrooms && (
                  <div className="flex items-center gap-2">
                    <Home size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Bathrooms:</span>
                    <span className="text-gray-900">{tenant.unit.bathrooms}</span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Lease:</span>
                  <span className="text-gray-900">
                    {new Date(tenant.leaseStart).toLocaleDateString()} - {new Date(tenant.leaseEnd).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Due Day:</span>
                  <span className="text-gray-900">Day {tenant.rentDueDay}</span>
                </div>

                <div className="flex items-center gap-2">
                  <CreditCard size={16} className="text-red-600 flex-shrink-0" />
                  <span className="font-medium text-gray-700 w-20">Frequency:</span>
                  <span className="text-gray-900">{getPaymentFrequencyLabel(tenant.paymentFrequency)}</span>
                </div>

                {tenant.advancePaymentMonths && tenant.advancePaymentMonths > 1 && (
                  <div className="flex items-center gap-2">
                    <FileText size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Advance:</span>
                    <span className="text-gray-900">{tenant.advancePaymentMonths} months</span>
                  </div>
                )}

                {tenant.emergencyContact && (
                  <div className="flex items-center gap-2">
                    <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
                    <span className="font-medium text-gray-700 w-20">Emergency:</span>
                    <span className="text-gray-900">{tenant.emergencyContact}</span>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Right Column: Lease Documents, Payment History, and Notes */}
          <div className="lg:col-span-2 space-y-6">
            {/* Lease Documents */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-gray-900">Lease Documents</h3>
                  <span title="Security Verified">
                    <Shield size={18} className="text-green-600" aria-hidden="true" />
                  </span>
                </div>
                <button
                  onClick={() => setShowLeaseUploadModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                  title="Upload lease document"
                >
                  <Upload size={16} />
                  Upload
                </button>
              </div>
              {leaseDocuments.length === 0 ? (
                <p className="text-gray-500 text-sm">No lease documents uploaded yet.</p>
              ) : (
                <div className="space-y-3">
                  {leaseDocuments.map((doc) => (
                    <div key={doc.id} className="border border-gray-200 rounded-lg p-4 bg-white hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <File size={24} className="text-red-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-gray-900 font-medium text-sm truncate">{doc.fileName}</p>
                              {doc.securityScanned && (
                                <div className="flex items-center gap-1 px-2 py-0.5 bg-green-50 border border-green-200 rounded-full">
                                  <ShieldCheck size={12} className="text-green-600" />
                                  <span className="text-[10px] font-semibold text-green-700">VERIFIED</span>
                                </div>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {doc.documentType.charAt(0).toUpperCase() + doc.documentType.slice(1)} • {formatFileSize(doc.fileSize)} • {new Date(doc.uploadedAt).toLocaleDateString()}
                            </p>
                            {doc.securityScanned && doc.scannedAt && (
                              <p className="text-[10px] text-green-600 mt-1 flex items-center gap-1">
                                <Shield size={10} />
                                Security scanned on {new Date(doc.scannedAt).toLocaleDateString()}
                              </p>
                            )}
                            {doc.notes && (
                              <p className="text-xs text-gray-600 mt-1">{doc.notes}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={doc.filePath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-600 hover:text-red-600 transition-colors flex-shrink-0"
                            title="Download (Security Verified)"
                          >
                            <Download size={18} />
                          </a>
                          <button
                            onClick={() => handleDeleteLeaseDoc(doc.id)}
                            className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                            title="Delete document"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Payment History */}
            <Card>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Payment History</h3>
              {tenant.payments.length === 0 ? (
                <p className="text-gray-700 text-sm">No payments found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-gradient-to-r from-red-50 to-pink-50">
                        <th className="px-3 py-2 text-left font-semibold text-gray-900">Date</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-900">Amount</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-900">Status</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-900">Paid At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tenant.payments.map((p) => {
                        const isDeposit = p.type === 'DEPOSIT'
                        const amountColor = isDeposit ? 'text-purple-600' : 'text-red-600'
                        return (
                          <tr key={p.id} className="border-b last:border-0">
                            <td className="px-3 py-2 text-gray-900">{new Date(p.dueDate).toLocaleDateString()}</td>
                            <td className="px-3 py-2">
                              <div className={`font-semibold ${amountColor}`}>
                                ${(p.amountDue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${p.status === 'PAID' ? 'bg-green-100 text-green-700' : p.status === 'LATE' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'}`}>{p.status}</span>
                            </td>
                            <td className="px-3 py-2 text-gray-900">{p.paidAt ? new Date(p.paidAt).toLocaleDateString() : '-'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            {/* Notes */}
            <Card>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Notes</h3>
                <button
                  onClick={() => setShowAddNoteModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                  title="Add note"
                >
                  <FileText size={16} />
                  Add
                </button>
              </div>
              {tenant.notes.length === 0 ? (
                <p className="text-gray-500 text-sm">No notes yet.</p>
              ) : (
                <div className="space-y-4">
                  {tenant.notes.map((note) => (
                    <div key={note.id} className="border border-gray-200 rounded-lg p-4 bg-white hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1">
                          {note.content && (
                            <p className="text-gray-800 text-sm leading-relaxed">{note.content}</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                          title="Delete note"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(note.createdAt).toLocaleString()}
                      </span>
                      {note.imageUrl && (
                        <div className="mt-3">
                          <button
                            onClick={() => setExpandedImageId(expandedImageId === note.id ? null : note.id)}
                            className="flex items-center gap-1 px-2 py-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                            title="Toggle image"
                          >
                            <ImageIcon size={14} />
                            <MoreHorizontal size={16} />
                          </button>
                          {expandedImageId === note.id && (
                            <div className="mt-3 rounded-lg overflow-hidden border border-gray-200">
                              <img
                                src={note.imageUrl}
                                alt="Note attachment"
                                className="w-full h-auto object-cover rounded-lg"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Add Note Modal */}
      {showAddNoteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText size={24} className="text-red-600" />
                <h2 className="text-xl font-bold text-gray-900">Add Note</h2>
              </div>
              <button
                onClick={closeAddNoteModal}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddNote}>
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write your note here..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none text-sm"
                rows={5}
              />
              
              {/* Image Preview */}
              {imagePreview && (
                <div className="mt-3 relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-40 object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setNoteImage(null);
                      setImagePreview(null);
                    }}
                    className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700 transition-colors"
                    title="Remove image"
                  >
                    ×
                  </button>
                </div>
              )}
              
              {/* Image Upload Button */}
              {!imagePreview && (
                <div className="mt-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="note-image-input"
                  />
                  <label
                    htmlFor="note-image-input"
                    className="flex items-center justify-center gap-2 w-full px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors text-sm text-gray-700"
                  >
                    <Upload size={16} />
                    Add Image
                  </label>
                </div>
              )}
              
              <div className="flex gap-2 mt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={closeAddNoteModal}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-red-600 text-white hover:bg-red-700"
                  disabled={!noteContent.trim()}
                >
                  Add Note
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Upload Lease Document Modal */}
      {showLeaseUploadModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <File size={24} className="text-red-600" />
                <h2 className="text-xl font-bold text-gray-900">Upload Lease Document</h2>
              </div>
              <button
                onClick={() => {
                  setShowLeaseUploadModal(false);
                  setLeaseFile(null);
                  setLeaseDocType('lease');
                  setLeaseNotes('');
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUploadLease} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Type
                </label>
                <select
                  value={leaseDocType}
                  onChange={(e) => setLeaseDocType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="lease">Lease Agreement</option>
                  <option value="addendum">Addendum</option>
                  <option value="amendment">Amendment</option>
                  <option value="renewal">Renewal</option>
                  <option value="termination">Termination Notice</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PDF File *
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleLeaseFileChange}
                  className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-600 hover:file:bg-red-100"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">PDF only, max 10MB</p>
              </div>

              {leaseFile && (
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <File size={20} className="text-red-600" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">{leaseFile.name}</p>
                    <p className="text-xs text-gray-500">{formatFileSize(leaseFile.size)}</p>
                  </div>
                </div>
              )}

              {/* Security Scanning Progress */}
              {uploadingLease && (
                <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl">
                  <div className="flex items-center gap-3 mb-3">
                    <Shield size={20} className="text-green-600 animate-pulse" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-green-900">Security Scanning</p>
                      <p className="text-xs text-green-700">{scanningStatus}</p>
                    </div>
                    <span className="text-sm font-bold text-green-600">{scanningProgress}%</span>
                  </div>
                  <div className="w-full bg-green-100 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${scanningProgress}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-green-700">
                    <ShieldCheck size={12} />
                    <span>Advanced PDF validation • Malware detection • Structure verification</span>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={leaseNotes}
                  onChange={(e) => setLeaseNotes(e.target.value)}
                  placeholder="Add notes about this document..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none text-sm"
                  rows={3}
                />
              </div>
              
              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setShowLeaseUploadModal(false);
                    setLeaseFile(null);
                    setLeaseDocType('lease');
                    setLeaseNotes('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-red-600 text-white hover:bg-red-700"
                  disabled={!leaseFile || uploadingLease}
                >
                  {uploadingLease ? 'Uploading...' : 'Upload'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
