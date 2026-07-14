import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { complaintService } from '../../services/api';
import QRCode from 'qrcode';
import { 
  ArrowLeft, Download, Star, MapPin, Calendar, Clock, AlertTriangle, 
  MessageSquare, User, Building, Image as ImageIcon, CheckCircle, RefreshCw,
  QrCode, FileText, CheckCircle2, ChevronRight, Shield
} from 'lucide-react';
import { showToast } from '../../components/ui/Toast';

const STATUS_STEPS = [
  { key: 'SUBMITTED', label: 'Submitted', desc: 'Grievance submitted by citizen.' },
  { key: 'AI_ANALYZED', label: 'AI Analysis', desc: 'Gemini checked duplicates and priority.' },
  { key: 'ASSIGNED', label: 'Department Dispatch', desc: 'Forwarded to relevant responder division.' },
  { key: 'ACCEPTED', label: 'Job Accepted', desc: 'Work order accepted by field engineer.' },
  { key: 'ON_PROGRESS', label: 'On Progress', desc: 'Repair crew is actively on-site.' },
  { key: 'PENDING_APPROVAL', label: 'Work Completed', desc: 'Inspection requested by team lead.' },
  { key: 'RESOLVED', label: 'Closed & Resolved', desc: 'Citizen confirmed resolution.' }
];

export const ComplaintDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState<any | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Rating & Reopen Form state
  const [ratingScore, setRatingScore] = useState(5);
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const [ratingComment, setRatingComment] = useState('');
  const [reopenRemarks, setReopenRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [showReopenForm, setShowReopenForm] = useState(false);

  useEffect(() => {
    if (id) {
      fetchDetails();
      generateQrCode(id);
    }
  }, [id]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      if (!id) return;
      const res = await complaintService.getDetails(id);
      setComplaint(res.complaint);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch complaint details.');
    } finally {
      setLoading(false);
    }
  };

  const generateQrCode = async (complaintId: string) => {
    try {
      const url = `${window.location.origin}/citizen/track/${complaintId}`;
      const dataUrl = await QRCode.toDataURL(url, { margin: 1, width: 140 });
      setQrCodeUrl(dataUrl);
    } catch (err) {
      console.error('Failed to generate QR Code:', err);
    }
  };

  const handleDownloadReceipt = () => {
    if (!id || !complaint) return;
    try {
      window.open(complaintService.getReceiptUrl(id), '_blank');
      showToast('Downloading official PDF receipt...', 'success');
    } catch (err) {
      showToast('Failed to download receipt.', 'error');
    }
  };

  const handleConfirmResolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setActionLoading(true);
    try {
      await complaintService.rate(id, { score: ratingScore, comment: ratingComment });
      showToast('Thank you for your rating! Grievance closed.', 'success');
      fetchDetails();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to submit rating.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopenComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !reopenRemarks) return;
    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('status', 'REOPENED');
      formData.append('remarks', reopenRemarks);
      await complaintService.updateStatus(id, formData);
      showToast('Grievance ticket reopened for audit review.', 'info');
      setShowReopenForm(false);
      setReopenRemarks('');
      fetchDetails();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to reopen complaint.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center transition-colors">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-10 h-10 border-4 border-govblue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-bold text-slate-500">Retrieving Tracking timeline...</span>
        </div>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 transition-colors">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md w-full shadow text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Ticket Not Found</h3>
          <p className="text-xs text-slate-400">{error || 'This SCM reference does not exist or access is restricted.'}</p>
          <button 
            onClick={() => navigate('/')}
            className="w-full py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white font-bold rounded-xl text-xs shadow-sm transition-all"
          >
            Return to Public Portal
          </button>
        </div>
      </div>
    );
  }

  const getCurrentStepIndex = () => {
    let currentIdx = STATUS_STEPS.findIndex(s => s.key === complaint.status);
    if (complaint.status === 'REOPENED') return 4; 
    if (complaint.status === 'REJECTED') return -1;
    return currentIdx;
  };

  const currentStepIndex = getCurrentStepIndex();

  // Resolution ETA Estimation Helper
  const getEta = () => {
    if (complaint.status === 'RESOLVED') return 'Resolved';
    if (complaint.status === 'REJECTED') return 'Rejected';
    const etas: Record<string, string> = {
      'Road Damage': '48 Hours',
      'Water Leakage': '12 Hours',
      'Drainage': '24 Hours',
      'Garbage': '12 Hours',
      'Street Light': '24 Hours',
      'Public Safety': '6 Hours'
    };
    return etas[complaint.category] || '36 Hours';
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">
      <main className="max-w-5xl mx-auto px-4 py-8">
        
        {/* Navigation back */}
        <button 
          onClick={() => {
            if (user?.role === 'CITIZEN') navigate('/citizen/dashboard');
            else if (user?.role === 'OFFICER') navigate('/officer/dashboard');
            else if (user?.role === 'RESPONDER') navigate('/responder/dashboard');
            else navigate('/');
          }}
          className="flex items-center space-x-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 mb-6 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Portal Dashboard</span>
        </button>

        {/* Header Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main timeline + details column */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* SCM Ticket Identity card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">SCM Reference ID</span>
                  <h2 className="text-xl font-bold font-display text-govblue-900 dark:text-white flex items-center space-x-2">
                    <span>{complaint.id}</span>
                    <span className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                      complaint.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-700' :
                      complaint.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                      complaint.status === 'REOPENED' ? 'bg-orange-100 text-orange-700' :
                      'bg-sky-100 text-sky-700'
                    }`}>
                      {complaint.status}
                    </span>
                  </h2>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={handleDownloadReceipt}
                    className="p-2 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-500 dark:text-slate-350 transition-colors"
                    title="Download Receipt Document"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {complaint.isEmergency && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center space-x-2 text-xs text-red-500 font-semibold animate-pulse">
                  <AlertTriangle className="w-4 h-4" />
                  <span>SAFETY EMERGENCY PROTOCOL INITIALIZED</span>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-slate-550 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-850">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</span>
                  <p className="font-bold text-slate-850 dark:text-white">{complaint.category}</p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ward Limit</span>
                  <p className="font-bold text-slate-850 dark:text-white">{complaint.ward?.name || `Ward ${complaint.wardId}`}</p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date Filed</span>
                  <p className="font-bold text-slate-850 dark:text-white flex items-center">
                    <Calendar className="w-4 h-4 mr-1 text-slate-400" />
                    <span>{new Date(complaint.createdAt).toLocaleDateString()}</span>
                  </p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Est. Resolution</span>
                  <p className="font-bold text-slate-850 dark:text-white flex items-center">
                    <Clock className="w-4 h-4 mr-1 text-sky-500" />
                    <span>{getEta()}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Description Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm mb-2">Complaint Incident description</h3>
                <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed text-justify bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-100 dark:border-slate-850/80">
                  {complaint.description}
                </p>
              </div>

              {complaint.landmark && (
                <div className="text-xs flex items-center space-x-1.5 text-slate-500">
                  <MapPin className="w-4 h-4 text-govblue-600" />
                  <span>Landmark: <span className="font-semibold text-slate-800 dark:text-white">{complaint.landmark}</span></span>
                </div>
              )}

              {/* Before Media Evidence previews */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Submitted Image Proof</span>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {complaint.images && complaint.images.map((img: string, i: number) => (
                    <div key={i} className="h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm relative group">
                      <img 
                        src={img.startsWith('/') ? `http://localhost:5000${img}` : img} 
                        alt="Evidence shot" 
                        className="w-full h-full object-cover transition transform hover:scale-105"
                      />
                    </div>
                  ))}
                  {(!complaint.images || complaint.images.length === 0) && (
                    <p className="text-xs text-slate-400 italic">No image files attached.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Before & After comparison block */}
            {(complaint.afterImage || complaint.beforeImage) && (complaint.status === 'PENDING_APPROVAL' || complaint.status === 'RESOLVED') && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm">Grievance Repair Verification</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Before Report</span>
                    <div className="h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm">
                      <img 
                        src={complaint.beforeImage?.startsWith('/') ? `http://localhost:5000${complaint.beforeImage}` : (complaint.beforeImage || (complaint.images && complaint.images[0]) || 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg')} 
                        alt="Before repair" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">After Completion Proof</span>
                    <div className="h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
                      {complaint.afterImage ? (
                        <img 
                          src={complaint.afterImage.startsWith('/') ? `http://localhost:5000${complaint.afterImage}` : complaint.afterImage} 
                          alt="After repair proof" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-slate-400 italic">Work proof photo pending.</span>
                      )}
                    </div>
                  </div>
                </div>

                {complaint.workReport && (
                  <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Responder Completion Notes</span>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{complaint.workReport}</p>
                  </div>
                )}
              </div>
            )}

            {/* Closure Verification Ratings Panel */}
            {complaint.status === 'PENDING_APPROVAL' && user?.role === 'CITIZEN' && (
              <div className="bg-gradient-to-tr from-sky-950/20 to-indigo-950/20 border border-sky-850/40 rounded-2xl p-6 shadow-sm space-y-6">
                <div>
                  <h3 className="font-bold text-sky-400 font-display text-base">Grievance Closure Request</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    The dispatch crew has submitted repair results. Review the after-proof photo and confirm resolution, or click Reopen if unresolved.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Approve / Rate form */}
                  <form onSubmit={handleConfirmResolution} className="space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm">
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">1. Confirm Resolution & Close</span>
                    
                    <div className="flex items-center space-x-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverScore(star)}
                          onMouseLeave={() => setHoverScore(null)}
                          onClick={() => setRatingScore(star)}
                          className="text-slate-350 hover:text-amber-400 transition-colors"
                          aria-label={`Rate ${star} star`}
                        >
                          <Star className={`w-5.5 h-5.5 transition-all ${
                            star <= (hoverScore !== null ? hoverScore : ratingScore) 
                              ? 'fill-amber-400 text-amber-500 scale-105' 
                              : 'text-slate-300 dark:text-slate-700'
                          }`} />
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      placeholder="Feedback Comment (e.g. Prompt repair, thanks!)"
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-850 dark:text-white focus:outline-none"
                    />

                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs shadow-md flex items-center justify-center space-x-1.5 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Confirm & Close Ticket</span>
                    </button>
                  </form>

                  {/* Reopen form details */}
                  <div className="space-y-3 p-4 bg-slate-950/20 border border-slate-800 rounded-xl flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-300 block">2. Not Satisfied with Redressal?</span>
                      <p className="text-[11px] text-slate-400 mt-1">If the repair is incomplete or missing, request an audit reopen.</p>
                    </div>

                    {showReopenForm ? (
                      <form onSubmit={handleReopenComplaint} className="space-y-2">
                        <textarea
                          required
                          rows={2}
                          placeholder="Detail outstanding issues..."
                          value={reopenRemarks}
                          onChange={(e) => setReopenRemarks(e.target.value)}
                          className="block w-full p-2 bg-slate-900 border border-slate-800 rounded text-xs text-white placeholder-slate-500 focus:outline-none"
                        />
                        <div className="flex space-x-2">
                          <button
                            type="submit"
                            disabled={actionLoading}
                            className="flex-1 py-1.5 bg-orange-600 hover:bg-orange-500 text-white font-bold rounded text-[11px] transition-colors"
                          >
                            Submit Reopen
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowReopenForm(false)}
                            className="px-3 py-1.5 border border-slate-800 text-slate-300 rounded text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setShowReopenForm(true)}
                        className="w-full py-2 bg-red-950/30 hover:bg-red-950/50 border border-red-900/40 text-red-450 text-red-400 font-bold rounded text-xs transition-colors flex items-center justify-center space-x-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reopen Grievance Ticket</span>
                      </button>
                    )}
                  </div>

                </div>
              </div>
            )}
            
          </div>

          {/* Timeline & QR code sidebar */}
          <div className="space-y-6">
            
            {/* Timeline progression tracker */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm mb-4">Chronological Progress</h3>
              
              {complaint.status === 'REJECTED' ? (
                <div className="p-4 bg-red-950/20 border border-red-800/40 text-red-500 rounded-lg text-xs space-y-1">
                  <p className="font-bold">❌ Complaint Rejected / Spam</p>
                  <p className="text-[10px] leading-relaxed text-slate-400">
                    Remarks: "{complaint.remarks || 'No detailed reason provided.'}"
                  </p>
                </div>
              ) : (
                <div className="relative border-l border-slate-200 dark:border-slate-850 ml-3 pl-6 space-y-6">
                  {STATUS_STEPS.map((step, idx) => {
                    const isCompleted = idx <= currentStepIndex;
                    const isCurrent = idx === currentStepIndex;
                    return (
                      <div key={step.key} className="relative">
                        {/* Bullets */}
                        <div className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 transition-all flex items-center justify-center ${
                          isCompleted
                            ? 'bg-govblue-600 border-govblue-600 dark:bg-sky-400 dark:border-sky-400 text-white'
                            : 'bg-white border-slate-200 dark:bg-slate-950 dark:border-slate-850'
                        }`}>
                          {isCompleted && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
                        </div>

                        {/* Labels */}
                        <div className="flex flex-col">
                          <span className={`text-xs font-bold leading-none ${
                            isCurrent
                              ? 'text-govblue-700 dark:text-sky-300 font-extrabold'
                              : isCompleted
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400'
                          }`}>
                            {step.label}
                          </span>
                          <span className="text-[9px] text-slate-450 text-slate-400 mt-1 leading-normal">
                            {step.desc}
                          </span>
                          
                          {isCurrent && (
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-1.5 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 rounded border border-slate-100 dark:border-slate-800 w-fit">
                              Active State
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* QR Scanner sidebar */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center">
              <h3 className="font-bold text-slate-900 dark:text-white font-display text-xs uppercase tracking-wider mb-2 flex items-center space-x-1">
                <QrCode className="w-4 h-4 text-sky-500" />
                <span>QR Code Tracking</span>
              </h3>
              <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-150 dark:border-slate-800 mb-2">
                {qrCodeUrl ? (
                  <img src={qrCodeUrl} alt="SCM QR Tracker" className="w-28 h-28 mix-blend-multiply dark:mix-blend-normal" />
                ) : (
                  <div className="w-28 h-28 bg-slate-200 dark:bg-slate-800 rounded animate-pulse"></div>
                )}
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed max-w-[200px]">
                Scan to load this tracking timeline on mobile devices instantly without entering credentials.
              </p>
            </div>

          </div>

        </div>

      </main>
    </div>
  );
};
