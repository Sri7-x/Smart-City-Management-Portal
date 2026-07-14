import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { complaintService } from '../../services/api';
import { 
  Shield, Check, X, AlertTriangle, Building, MapPin, 
  Layers, Filter, Search, ChevronRight, User, Settings, ArrowRight, Eye, RefreshCw,
  LogOut, ClipboardList, Clock, Image as ImageIcon, Map, CheckSquare
} from 'lucide-react';
import { showToast } from '../../components/ui/Toast';

export const ResponderDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Tasks queues
  const [complaints, setComplaints] = useState<any[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form State
  const [actionStatus, setActionStatus] = useState('ON_PROGRESS');
  const [completionFile, setCompletionFile] = useState<File | null>(null);
  const [workReport, setWorkReport] = useState('');
  const [remarks, setRemarks] = useState('');

  // Interactive Checklist State
  const [checkSafetyTape, setCheckSafetyTape] = useState(false);
  const [checkToolsReadied, setCheckToolsReadied] = useState(false);
  const [checkDebrisCleared, setCheckDebrisCleared] = useState(false);

  useEffect(() => {
    loadDepartmentTasks();
  }, []);

  // Auto reset checklist on complaint change
  useEffect(() => {
    setCheckSafetyTape(false);
    setCheckToolsReadied(false);
    setCheckDebrisCleared(false);
    setCompletionFile(null);
    setWorkReport('');
    setRemarks('');
    if (selectedComplaint) {
      setActionStatus(selectedComplaint.status === 'ACCEPTED' ? 'ON_PROGRESS' : 'PENDING_APPROVAL');
    }
  }, [selectedComplaint]);

  const loadDepartmentTasks = async () => {
    setLoading(true);
    try {
      const res = await complaintService.getAll();
      
      // Filter out rejected/resolved/submitted from responder queue
      const responderQueue = (res.complaints || []).filter((c: any) => 
        c.status !== 'SUBMITTED' && c.status !== 'AI_ANALYZED' && c.status !== 'RESOLVED' && c.status !== 'REJECTED'
      );
      
      setComplaints(responderQueue);
      if (responderQueue.length > 0 && !selectedComplaint) {
        setSelectedComplaint(responderQueue[0]);
      }
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    // Enforce checklist validation on closure request
    if (actionStatus === 'PENDING_APPROVAL') {
      if (!checkSafetyTape || !checkToolsReadied || !checkDebrisCleared) {
        showToast('Please complete all items on the safety & compliance checklist.', 'warning');
        return;
      }
      if (!completionFile) {
        showToast('Please upload a completed work proof photo.', 'warning');
        return;
      }
      if (!workReport.trim()) {
        showToast('Please describe the work repair details in the report.', 'warning');
        return;
      }
    }

    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('status', actionStatus);
      formData.append('remarks', remarks || `Status transitioned to ${actionStatus}`);
      
      if (workReport) {
        formData.append('workReport', workReport);
      }
      if (completionFile) {
        formData.append('afterImage', completionFile);
      }

      await complaintService.updateStatus(selectedComplaint.id, formData);
      showToast(`Work order status updated to: ${actionStatus}`, 'success');

      // Reload lists and details
      const freshDetails = await complaintService.getDetails(selectedComplaint.id);
      setSelectedComplaint(freshDetails.complaint);
      loadDepartmentTasks();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to update work order status.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const getPriorityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-500 text-white';
      case 'HIGH': return 'bg-orange-500 text-white';
      case 'MEDIUM': return 'bg-yellow-500 text-slate-900';
      default: return 'bg-blue-500 text-white';
    }
  };

  // Maps Navigation URL helper
  const getMapsUrl = (lat: number, lng: number) => {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-govblue-700 to-sky-500 flex items-center justify-center shadow-lg">
              <ClipboardList className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white leading-none uppercase">
                Field Responder Hub
              </h1>
              <span className="text-[9px] text-slate-500 font-bold tracking-widest mt-0.5 block uppercase">
                Department: {user?.department?.name || 'Municipal Works'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold px-3 py-1.5 rounded-lg border border-slate-200/50 dark:border-slate-800 uppercase">
              Oper. Unit: {user?.name || 'Field Lead'}
            </span>
            <button 
              onClick={() => { logout(); navigate('/login'); }}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              title="Sign Out"
            >
              <LogOut className="w-5.5 h-5.5" />
            </button>
          </div>
        </div>
      </header>

      {/* CORE FRAME */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex flex-col space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1">
          
          {/* Assigned Grievances List (Left Panel) */}
          <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm flex flex-col max-h-[600px]">
            <div className="p-4 border-b border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-white font-display">Assigned Work Orders</span>
              <button 
                onClick={loadDepartmentTasks}
                className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                title="Reload tasks"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-8 h-8 border-4 border-govblue-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : complaints.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <Layers className="w-10 h-10 mb-2 text-slate-350 dark:text-slate-850" />
                <p className="text-xs font-semibold">No issues currently assigned.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-850">
                {complaints.map((c) => {
                  const isSel = selectedComplaint?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedComplaint(c)}
                      className={`p-4 cursor-pointer transition-all flex flex-col space-y-2 border-l-4 ${
                        isSel
                          ? 'bg-govblue-50/40 dark:bg-slate-950/40 border-l-govblue-600 dark:border-l-sky-400'
                          : 'border-l-transparent hover:bg-slate-50/20 dark:hover:bg-slate-950/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold text-govblue-700 dark:text-sky-350">{c.id}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${getPriorityColor(c.aiPrediction?.severity)}`}>
                          {c.aiPrediction?.severity || 'MEDIUM'}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">{c.title}</h4>
                      <div className="flex justify-between items-center text-[9px] text-slate-400">
                        <span className="flex items-center"><MapPin className="w-3 h-3 mr-0.5" />{c.landmark || 'No Landmark'}</span>
                        <span className="font-bold uppercase">{c.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grievance Inspection Panel (Right Side) */}
          <div className="lg:col-span-2 flex flex-col space-y-6">
            
            {selectedComplaint ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm p-6 space-y-6 overflow-y-auto max-h-[600px]">
                
                {/* Header details */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-bold text-slate-900 dark:text-white font-display">{selectedComplaint.id}</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${getPriorityColor(selectedComplaint.aiPrediction?.severity)}`}>
                        {selectedComplaint.aiPrediction?.severity || 'MEDIUM'}
                      </span>
                      {selectedComplaint.isEmergency && (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-red-500 text-white uppercase animate-pulse">SAFETY EMERGENCY</span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-805 dark:text-slate-200 mt-1 font-display">{selectedComplaint.title}</h3>
                  </div>
                </div>

                {/* Description & mapping data */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2 space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Grievance Details</span>
                    <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed text-justify bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850/80">
                      {selectedComplaint.description}
                    </p>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-500 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                      <div><span className="font-bold text-slate-400 block mb-0.5">Ward Limit</span> <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedComplaint.ward?.name}</span></div>
                      <div><span className="font-bold text-slate-400 block mb-0.5">Reference Landmark</span> <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedComplaint.landmark || 'None'}</span></div>
                      
                      <div className="col-span-1 sm:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-400 block mb-0.5">Geographical GPS Pin</span>
                          <span className="font-mono text-[10px]">{selectedComplaint.latitude}, {selectedComplaint.longitude}</span>
                        </div>
                        <a
                          href={getMapsUrl(selectedComplaint.latitude, selectedComplaint.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-1.5 bg-govblue-600 hover:bg-govblue-500 text-white text-[10px] font-bold rounded-lg transition-colors flex items-center space-x-1"
                        >
                          <Map className="w-3.5 h-3.5" />
                          <span>Google Maps Navigation</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Before Image Proof</span>
                    <div className="h-32 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shadow-inner">
                      {selectedComplaint.images && selectedComplaint.images[0] ? (
                        <img 
                          src={selectedComplaint.images[0].startsWith('/') ? `http://localhost:5000${selectedComplaint.images[0]}` : selectedComplaint.images[0]} 
                          alt="Grievance proof" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 italic text-[10px]">No Photo Proof</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status Transitions Form */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white font-display text-sm uppercase tracking-wider">Update Work Order Status</h4>
                  
                  <form onSubmit={handleStatusUpdate} className="space-y-4">
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Status selectors */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Select Active Status *</label>
                        <select
                          value={actionStatus}
                          onChange={(e) => setActionStatus(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                        >
                          <option value="ON_PROGRESS">ON_PROGRESS</option>
                          <option value="WAITING_MATERIALS">WAITING_MATERIALS</option>
                          <option value="CANNOT_RESOLVE">CANNOT_RESOLVE</option>
                          <option value="PENDING_APPROVAL">PENDING_APPROVAL (Request Inspection)</option>
                        </select>
                      </div>

                      {/* Photo verification upload */}
                      {actionStatus === 'PENDING_APPROVAL' && (
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Upload After Image (Work Proof) *</label>
                          <input
                            type="file"
                            required
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                setCompletionFile(e.target.files[0]);
                                showToast('Completion proof attached.', 'success');
                              }
                            }}
                            className="block w-full text-xs text-slate-500 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50 dark:bg-slate-950 px-2 py-1.5 focus:outline-none"
                          />
                        </div>
                      )}

                    </div>

                    {/* Completion Checklist details (Conditional for Pending approval validation) */}
                    {actionStatus === 'PENDING_APPROVAL' && (
                      <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl space-y-3">
                        <div className="flex items-center space-x-1 text-xs font-bold text-amber-600 dark:text-amber-500 uppercase tracking-wide">
                          <CheckSquare className="w-4 h-4 mr-0.5" />
                          <span>Muncipal Compliance Checklist</span>
                        </div>
                        
                        <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                          <label className="flex items-center space-x-2.5 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={checkSafetyTape}
                              onChange={(e) => setCheckSafetyTape(e.target.checked)}
                              className="w-4 h-4 rounded text-govblue-600 focus:ring-govblue-500"
                            />
                            <span>Safety markers and warning tape cleared from public paths</span>
                          </label>
                          <label className="flex items-center space-x-2.5 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={checkToolsReadied}
                              onChange={(e) => setCheckToolsReadied(e.target.checked)}
                              className="w-4 h-4 rounded text-govblue-600 focus:ring-govblue-500"
                            />
                            <span>All engineering equipment, tools, and unused materials loaded</span>
                          </label>
                          <label className="flex items-center space-x-2.5 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={checkDebrisCleared}
                              onChange={(e) => setCheckDebrisCleared(e.target.checked)}
                              className="w-4 h-4 rounded text-govblue-600 focus:ring-govblue-500"
                            />
                            <span>Repair zone debris swept and pathways fully cleared</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Report details */}
                    {actionStatus === 'PENDING_APPROVAL' && (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Work Report / Repair Details *</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="Detail materials, labour hours, concrete depth, and team names involved..."
                          value={workReport}
                          onChange={(e) => setWorkReport(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Basic Progress Remarks */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Progress Update Comments / Remarks</label>
                      <textarea
                        rows={2}
                        placeholder="Add remarks detailing delays, weather conditions, or status changes..."
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={actionLoading}
                      className="w-full py-2.5 bg-govblue-600 hover:bg-govblue-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5"
                    >
                      {actionLoading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
                      <span>{actionLoading ? 'Updating work order...' : 'Commit Status Update'}</span>
                    </button>

                  </form>
                </div>

              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm p-12 text-center text-slate-400">
                <ClipboardList className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-800" />
                <p className="text-sm font-semibold">Select an assigned work order from the queue to start work logs.</p>
              </div>
            )}
          </div>

        </div>

      </main>
    </div>
  );
};
