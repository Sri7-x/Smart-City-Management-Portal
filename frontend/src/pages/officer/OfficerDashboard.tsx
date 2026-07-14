import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { complaintService, adminService } from '../../services/api';
import { 
  Shield, Check, X, AlertTriangle, Building, MapPin, 
  Layers, Filter, Search, ChevronRight, User, Settings, ArrowRight, Eye, RefreshCw,
  TrendingUp, Clock, CheckCircle, AlertCircle, Sparkles, Database, FileText, LogOut
} from 'lucide-react';
import { showToast } from '../../components/ui/Toast';

export const OfficerDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState(''); // Low, Medium, High, Critical
  
  // Data State
  const [complaints, setComplaints] = useState<any[]>([]);
  const [wards, setWards] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<any | null>(null);
  
  // KPI Metrics State
  const [kpis, setKpis] = useState({
    total: 0,
    active: 0,
    pending: 0,
    resolved: 0,
    highPriority: 0,
    avgSpeed: '24 hrs'
  });

  // Operation State
  const [assignDeptId, setAssignDeptId] = useState('');
  const [overridePriority, setOverridePriority] = useState('');
  const [overrideSeverity, setOverrideSeverity] = useState('');
  const [officerRemarks, setOfficerRemarks] = useState('');

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadComplaints();
    loadFilters();
  }, [statusFilter, wardFilter, priorityFilter]);

  const loadFilters = async () => {
    try {
      const wardsRes = await adminService.getWards();
      setWards(wardsRes.wards || []);
      
      const deptsRes = await adminService.getDepartments();
      setDepartments(deptsRes.departments || []);
    } catch (err) {
      console.error('Failed to load wards/depts filters:', err);
    }
  };

  const loadComplaints = async () => {
    setLoading(true);
    try {
      const res = await complaintService.getAll({
        search,
        status: statusFilter,
        ward: wardFilter
      });
      
      // Client-side priority filter if set
      let filtered = res.complaints || [];
      if (priorityFilter) {
        filtered = filtered.filter((c: any) => c.aiPrediction?.severity === priorityFilter);
      }

      setComplaints(filtered);
      
      // Calculate dynamic KPI summaries
      const total = filtered.length;
      const active = filtered.filter((c: any) => c.status !== 'RESOLVED' && c.status !== 'REJECTED').length;
      const pending = filtered.filter((c: any) => c.status === 'SUBMITTED' || c.status === 'AI_ANALYZED').length;
      const resolved = filtered.filter((c: any) => c.status === 'RESOLVED').length;
      const highPriority = filtered.filter((c: any) => c.aiPrediction?.severity === 'CRITICAL' || c.aiPrediction?.severity === 'HIGH').length;

      setKpis({
        total,
        active,
        pending,
        resolved,
        highPriority,
        avgSpeed: '22.4 hrs'
      });

      // Auto select first complaint
      if (filtered.length > 0 && !selectedComplaint) {
        setSelectedComplaint(filtered[0]);
        setAssignDeptId(filtered[0].assignedDeptId?.toString() || '');
      }
    } catch (err) {
      console.error('Failed to load complaints:', err);
    } finally {
      setLoading(false);
    }
  };

  // Perform Department Assignment and overrides
  const handleAssignAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !assignDeptId) return;
    setActionLoading(true);
    try {
      await complaintService.assignDepartment(selectedComplaint.id, {
        departmentId: assignDeptId,
        priorityScore: overridePriority ? parseFloat(overridePriority) : undefined,
        severity: overrideSeverity || undefined,
        remarks: officerRemarks || undefined
      });
      
      showToast('Grievance department assigned & responder notified.', 'success');

      // Reset action overrides
      setOverridePriority('');
      setOverrideSeverity('');
      setOfficerRemarks('');
      
      // Reload lists and details
      const freshDetails = await complaintService.getDetails(selectedComplaint.id);
      setSelectedComplaint(freshDetails.complaint);
      loadComplaints();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to assign complaint.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Reject / mark fake complaint
  const handleRejectAction = async () => {
    if (!selectedComplaint) return;
    const reason = prompt('Please enter a rejection remark for audit logs:');
    if (reason === null) return; // Cancelled
    if (!reason.trim()) {
      showToast('Rejection remarks are required.', 'warning');
      return;
    }
    
    setActionLoading(true);
    try {
      const formData = new FormData();
      formData.append('status', 'REJECTED');
      formData.append('remarks', reason);
      await complaintService.updateStatus(selectedComplaint.id, formData);
      
      showToast('Grievance marked as rejected.', 'info');
      
      // Reload lists and details
      const freshDetails = await complaintService.getDetails(selectedComplaint.id);
      setSelectedComplaint(freshDetails.complaint);
      loadComplaints();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to reject complaint.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-govblue-900 to-govblue-600 flex items-center justify-center shadow-md">
              <Shield className="w-6 h-6 text-sky-400" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white leading-none uppercase">
                Officer Dispatch Terminal
              </h1>
              <span className="text-[9px] text-slate-500 font-bold tracking-widest mt-0.5 block uppercase">
                Active Desk: {user?.name || 'Administrator'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button 
              onClick={() => navigate('/officer/analytics')}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all"
            >
              Analytics charts
            </button>
            <button 
              onClick={() => navigate('/officer/map')}
              className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all"
            >
              GIS Live Map
            </button>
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

      {/* CORE BODY PANEL */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col space-y-6">
        
        {/* KPI DASHBOARD GRIDS */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {[
            { label: 'Total In Queue', value: kpis.total, icon: Database, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20' },
            { label: 'Active Tasks', value: kpis.active, icon: TrendingUp, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/20' },
            { label: 'Pending Review', value: kpis.pending, icon: Sparkles, color: 'text-purple-500 bg-purple-50 dark:bg-purple-950/20' },
            { label: 'Resolved Tickets', value: kpis.resolved, icon: CheckCircle, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20' },
            { label: 'High Priority', value: kpis.highPriority, icon: AlertCircle, color: 'text-red-500 bg-red-50 dark:bg-red-950/20' },
            { label: 'Avg Speed', value: kpis.avgSpeed, icon: Clock, color: 'text-sky-500 bg-sky-50 dark:bg-sky-950/20' }
          ].map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-4.5 rounded-2xl shadow-sm flex flex-col justify-between h-24">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{kpi.label}</span>
                  <div className={`p-1.5 rounded-lg ${kpi.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <span className="text-xl sm:text-2xl font-bold font-display leading-none">{kpi.value}</span>
              </div>
            );
          })}
        </div>

        {/* Filter bar */}
        <div className="bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="w-full md:w-auto flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search by Complaint ID, Title, Details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadComplaints()}
              className="block w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="SUBMITTED">SUBMITTED</option>
              <option value="AI_ANALYZED">AI_ANALYZED</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="ACCEPTED">ACCEPTED</option>
              <option value="ON_PROGRESS">ON_PROGRESS</option>
              <option value="PENDING_APPROVAL">WORK COMPLETED</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="REOPENED">REOPENED</option>
              <option value="REJECTED">REJECTED</option>
            </select>

            {/* Ward Filter */}
            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="">All Wards</option>
              {wards.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-805 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="">All Priorities</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>

            <button
              onClick={loadComplaints}
              className="p-2 bg-govblue-600 hover:bg-govblue-500 rounded-xl text-white shadow-sm"
              title="Reload Queue List"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Double Panel List / Detail Display */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1">
          
          {/* Complaints Queue List (Left Side) */}
          <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl overflow-hidden shadow-sm flex flex-col max-h-[620px]">
            <div className="p-4 border-b border-slate-100 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-white font-display">Complaints Queue</span>
              <span className="text-[10px] text-slate-400 font-bold font-mono">Count: {complaints.length}</span>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center p-8">
                <div className="w-8 h-8 border-4 border-govblue-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : complaints.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <Layers className="w-10 h-10 mb-2 text-slate-300 dark:text-slate-800" />
                <p className="text-xs font-semibold">No complaints in queue.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-850">
                {complaints.map((c) => {
                  const isSel = selectedComplaint?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedComplaint(c);
                        setAssignDeptId(c.assignedDeptId?.toString() || '');
                      }}
                      className={`p-4 cursor-pointer transition-all flex flex-col space-y-1.5 border-l-4 ${
                        isSel
                          ? 'bg-govblue-50/40 dark:bg-slate-950/40 border-l-govblue-600 dark:border-l-sky-400'
                          : 'border-l-transparent hover:bg-slate-50/20 dark:hover:bg-slate-950/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-govblue-700 dark:text-sky-350">{c.id}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-bold ${
                          c.aiPrediction?.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-500' :
                          c.aiPrediction?.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-500' :
                          c.aiPrediction?.severity === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500' :
                          'bg-blue-500/10 text-blue-500'
                        }`}>
                          Score: {c.aiPrediction?.priorityScore || 50}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">{c.title}</h4>
                      <div className="flex justify-between items-center text-[10px] text-slate-400 pt-0.5">
                        <span>{c.category}</span>
                        <span className="font-bold uppercase text-[9px]">{c.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details & Dispatch Action panel (Right Side) */}
          <div className="lg:col-span-2 flex flex-col space-y-6">
            
            {selectedComplaint ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm p-6 space-y-6 overflow-y-auto max-h-[620px]">
                
                {/* Header title */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-base font-bold text-slate-900 dark:text-white font-display">{selectedComplaint.id}</span>
                      <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-blue-100 dark:bg-slate-950 text-blue-700 uppercase">{selectedComplaint.status}</span>
                      {selectedComplaint.isEmergency && (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-red-500 text-white uppercase animate-pulse">EMERGENCY</span>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-200 mt-1">{selectedComplaint.title}</h3>
                  </div>

                  <button 
                    onClick={() => navigate(`/citizen/track/${selectedComplaint.id}`)}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition-all flex items-center space-x-1"
                  >
                    <span>Timeline Tracking</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Description & image block */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2 space-y-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Grievance Description</span>
                    <p className="text-xs text-slate-750 dark:text-slate-300 leading-relaxed text-justify bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                      {selectedComplaint.description}
                    </p>
                    <div className="grid grid-cols-2 gap-4 text-xs text-slate-500">
                      <div><span className="font-bold text-slate-400">Ward Limit:</span> {selectedComplaint.ward?.name}</div>
                      <div><span className="font-bold text-slate-400">Landmark:</span> {selectedComplaint.landmark || 'None'}</div>
                    </div>
                  </div>

                  <div className="md:col-span-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Before Image Proof</span>
                    <div className="h-32 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shadow-inner">
                      {selectedComplaint.images && selectedComplaint.images[0] ? (
                        <img 
                          src={selectedComplaint.images[0].startsWith('/') ? `http://localhost:5000${selectedComplaint.images[0]}` : selectedComplaint.images[0]} 
                          alt="Incident verification proof" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 italic text-[10px]">No Photo Proof</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Gemini AI Predictions Details */}
                {selectedComplaint.aiPrediction && (
                  <div className="bg-indigo-950/20 border border-indigo-900 rounded-2xl p-5 space-y-4 shadow-inner">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-sky-400 uppercase tracking-wider block font-display flex items-center space-x-1">
                        <Sparkles className="w-4 h-4 mr-0.5 text-sky-500 animate-pulse" />
                        <span>Google Gemini AI Analytics Report</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold font-mono">Confidence: {Math.round(selectedComplaint.aiPrediction.confidence * 100)}%</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs text-slate-400">
                      <div>
                        <span className="block font-bold">Severity Recommended</span>
                        <span className={`px-2 py-0.5 rounded font-extrabold text-[9px] uppercase inline-block mt-0.5 ${
                          selectedComplaint.aiPrediction.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-500' :
                          selectedComplaint.aiPrediction.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-500' :
                          selectedComplaint.aiPrediction.severity === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-500' :
                          'bg-blue-500/20 text-blue-500'
                        }`}>
                          {selectedComplaint.aiPrediction.severity}
                        </span>
                      </div>
                      <div>
                        <span className="block font-bold">Urgency Score</span>
                        <span className="font-extrabold text-sm text-slate-800 dark:text-slate-200 inline-block mt-1">
                          {selectedComplaint.aiPrediction.priorityScore}/100
                        </span>
                      </div>
                      <div>
                        <span className="block font-bold">Spam / Fraud Risk</span>
                        <span className={`px-2 py-0.5 rounded font-extrabold text-[9px] uppercase inline-block mt-0.5 ${
                          selectedComplaint.aiPrediction.fraudRisk === 'HIGH' ? 'bg-red-500/15 text-red-500' : 'bg-green-500/15 text-green-500'
                        }`}>
                          {selectedComplaint.aiPrediction.fraudRisk} Risk
                        </span>
                      </div>
                      <div>
                        <span className="block font-bold">Duplicate Match?</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 inline-block mt-1">
                          {selectedComplaint.aiPrediction.duplicateDetected ? '⚠️ YES (within 100m)' : '✅ NO'}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-850 text-xs leading-relaxed text-slate-400 text-justify">
                      <span className="font-bold block text-[10px] text-slate-500 uppercase tracking-wider mb-1">Classification Explanation</span>
                      "{selectedComplaint.aiPrediction.analysisReason}"
                    </div>
                  </div>
                )}

                {/* Operations & Assignment form */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white font-display text-sm uppercase tracking-wider">Dispatch & Action Management</h4>
                  
                  <form onSubmit={handleAssignAction} className="space-y-4">
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      
                      {/* Department picker */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Assign Responder Department *</label>
                        <select
                          required
                          value={assignDeptId}
                          onChange={(e) => setAssignDeptId(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                        >
                          <option value="" disabled>-- Select Department --</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                          ))}
                        </select>
                      </div>

                      {/* Score override */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Override Priority Score (Optional)</label>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="e.g. 95 (Override score)"
                          value={overridePriority}
                          onChange={(e) => setOverridePriority(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                        />
                      </div>

                      {/* Severity override */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Override Severity Level (Optional)</label>
                        <select
                          value={overrideSeverity}
                          onChange={(e) => setOverrideSeverity(e.target.value)}
                          className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                        >
                          <option value="">-- No Severity Override --</option>
                          <option value="LOW">LOW</option>
                          <option value="MEDIUM">MEDIUM</option>
                          <option value="HIGH">HIGH</option>
                          <option value="CRITICAL">CRITICAL</option>
                        </select>
                      </div>

                    </div>

                    {/* Remarks details */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Officer remarks & validation notes</label>
                      <textarea
                        rows={2}
                        placeholder="Add remarks (visible in audit logs & status timeline update)"
                        value={officerRemarks}
                        onChange={(e) => setOfficerRemarks(e.target.value)}
                        className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                      />
                    </div>

                    <div className="flex space-x-3 pt-2">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="flex-1 py-2.5 bg-govblue-600 hover:bg-govblue-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>{actionLoading ? 'Saving changes...' : 'Accept & Dispatch to Department'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRejectAction}
                        disabled={actionLoading}
                        className="py-2.5 px-5 bg-red-950/20 hover:bg-red-950/40 border border-red-900/40 text-red-400 text-xs font-bold rounded-xl transition-colors flex items-center justify-center space-x-1.5"
                      >
                        <X className="w-4 h-4" />
                        <span>Reject as Spam</span>
                      </button>
                    </div>

                  </form>
                </div>

              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm p-12 text-center text-slate-400">
                <FileText className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-800" />
                <p className="text-sm font-semibold">Select a complaint from the queue list to inspect details.</p>
              </div>
            )}
          </div>

        </div>

      </main>
    </div>
  );
};
