import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/api';
import { 
  Shield, UserPlus, FileText, Settings, Users, LogOut, CheckCircle, 
  AlertTriangle, RefreshCw, Key, Building, MapPin, Download, Database, Server, Cpu
} from 'lucide-react';
import { showToast } from '../../components/ui/Toast';

export const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Navigation State
  const [activeTab, setActiveTab] = useState<'PROVISION' | 'STAFF' | 'LOGS'>('PROVISION');

  // Staff creation form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'OFFICER' | 'RESPONDER'>('OFFICER');
  const [wardId, setWardId] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  // Loaded configuration states
  const [wards, setWards] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [staffUsers, setStaffUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  const [formLoading, setFormLoading] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  // Live System Telemetry Mock State
  const [cpuUsage, setCpuUsage] = useState(38);
  const [memoryUsage, setMemoryUsage] = useState(62);
  const [apiHits, setApiHits] = useState(482);

  useEffect(() => {
    loadMetadata();
    
    // Animate Server Telemetry Dials
    const interval = setInterval(() => {
      setCpuUsage((prev) => Math.min(Math.max(prev + (Math.random() * 6 - 3), 10), 95));
      setMemoryUsage((prev) => Math.min(Math.max(prev + (Math.random() * 2 - 1), 40), 90));
      setApiHits((prev) => prev + Math.floor(Math.random() * 4));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeTab === 'STAFF') loadStaffList();
    if (activeTab === 'LOGS') loadAuditLogs();
  }, [activeTab]);

  const loadMetadata = async () => {
    try {
      const wardsRes = await adminService.getWards();
      setWards(wardsRes.wards || []);

      const deptsRes = await adminService.getDepartments();
      setDepartments(deptsRes.departments || []);
    } catch (err) {
      console.error('Failed to load wards/departments metadata:', err);
    }
  };

  const loadStaffList = async () => {
    try {
      const res = await adminService.getUsers();
      const staffOnly = (res.users || []).filter((u: any) => u.role !== 'CITIZEN');
      setStaffUsers(staffOnly);
    } catch (err) {
      console.error('Failed to load staff list:', err);
    }
  };

  const loadAuditLogs = async () => {
    setLogsLoading(true);
    try {
      const res = await adminService.getAuditLogs();
      setAuditLogs(res.logs || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setFormLoading(true);

    try {
      await adminService.createUser({
        name,
        email,
        password,
        phone,
        role,
        wardId: role === 'OFFICER' && wardId ? parseInt(wardId) : undefined,
        departmentId: role === 'RESPONDER' && departmentId ? parseInt(departmentId) : undefined
      });

      const success = `Staff account for ${name} (${role}) registered successfully.`;
      setSuccessMsg(success);
      showToast(success, 'success');
      
      setName('');
      setEmail('');
      setPassword('');
      setPhone('');
      setWardId('');
      setDepartmentId('');
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to create staff user account.';
      setError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setFormLoading(false);
    }
  };

  // Frontend CSV Export tool
  const exportToCSV = (data: any[], headers: string[], filename: string) => {
    if (data.length === 0) {
      showToast('No entries to export.', 'warning');
      return;
    }
    
    const rows = data.map((row: any) => {
      return headers.map(header => {
        const val = row[header];
        if (typeof val === 'object' && val !== null) {
          return `"${val.name || val.id || ''}"`;
        }
        return `"${val || ''}"`;
      }).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast(`${filename} CSV report generated and downloaded.`, 'success');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-900 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-750 to-indigo-600 flex items-center justify-center shadow-lg">
              <Shield className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-white leading-none uppercase">
                Super Administrator Dashboard
              </h1>
              <span className="text-[9px] text-slate-500 font-bold tracking-widest mt-0.5 block uppercase">
                Session Desk: {user?.name || 'Super Admin'}
              </span>
            </div>
          </div>

          <button 
            onClick={() => { logout(); navigate('/login'); }}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* CORE FRAME */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex flex-col space-y-6">
        
        {/* TELEMETRY HARDWARE STATUS mock cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-slide-in">
          
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl text-indigo-500">
              <Cpu className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Container CPU Load</span>
              <span className="text-xl font-bold font-display dark:text-white">{cpuUsage.toFixed(1)}%</span>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full transition-all duration-1000" style={{ width: `${cpuUsage}%` }}></div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-sky-50 dark:bg-sky-950/20 rounded-xl text-sky-500">
              <Server className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Node Memory Allocated</span>
              <span className="text-xl font-bold font-display dark:text-white">{memoryUsage.toFixed(1)}%</span>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                <div className="bg-sky-500 h-full rounded-full transition-all duration-1000" style={{ width: `${memoryUsage}%` }}></div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl text-emerald-500">
              <Database className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Database Status</span>
              <span className="text-xl font-bold font-display dark:text-white flex items-center space-x-1">
                <span>CONNECTED</span>
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
              </span>
              <span className="text-[9.5px] text-slate-400 block mt-1">Pool Status: 12 Active Connections</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-5 rounded-2xl shadow-sm flex items-center space-x-4">
            <div className="p-3 bg-purple-50 dark:bg-purple-950/20 rounded-xl text-purple-500">
              <RefreshCw className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">API Socket Requests</span>
              <span className="text-xl font-bold font-display dark:text-white">{apiHits} reqs</span>
              <span className="text-[9.5px] text-slate-400 block mt-1">Average Response Latency: 12ms</span>
            </div>
          </div>

        </div>

        {/* Tab Selection */}
        <div className="flex space-x-6 border-b border-slate-200 dark:border-slate-900 pb-4 mb-2">
          <button
            onClick={() => { setActiveTab('PROVISION'); setError(''); setSuccessMsg(''); }}
            className={`flex items-center space-x-2 pb-2 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'PROVISION'
                ? 'border-indigo-500 text-indigo-700 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Provision Staff</span>
          </button>
          
          <button
            onClick={() => setActiveTab('STAFF')}
            className={`flex items-center space-x-2 pb-2 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'STAFF'
                ? 'border-indigo-500 text-indigo-700 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Staff Directory</span>
          </button>

          <button
            onClick={() => setActiveTab('LOGS')}
            className={`flex items-center space-x-2 pb-2 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'LOGS'
                ? 'border-indigo-500 text-indigo-700 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>System Audit Logs</span>
          </button>
        </div>

        {/* Tab Panels */}
        {activeTab === 'PROVISION' ? (
          
          /* PROVISION STAFF PANEL */
          <div className="max-w-2xl mx-auto w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-display mb-4">
              Register Municipal Officer / Responder Account
            </h3>

            {error && (
              <div className="p-3 bg-red-950/40 border border-red-800/40 text-red-400 rounded-xl text-xs font-medium mb-4">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 rounded-xl text-xs font-medium mb-4">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleCreateStaff} className="space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Staff name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Corporate Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="email@smartcity.gov"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="10 digit number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Role config parameters */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-850 pt-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Designated Role *</label>
                  <select
                    value={role}
                    onChange={(e: any) => setRole(e.target.value)}
                    className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="OFFICER">OFFICER</option>
                    <option value="RESPONDER">RESPONDER</option>
                  </select>
                </div>

                {role === 'OFFICER' ? (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Assign Ward Zone</label>
                    <select
                      value={wardId}
                      onChange={(e) => setWardId(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                    >
                      <option value="">-- No Ward Boundary (Global) --</option>
                      {wards.map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Assign Department Link *</label>
                    <select
                      required
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                    >
                      <option value="" disabled>-- Select Department --</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={formLoading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-md mt-2"
              >
                {formLoading ? 'Provisioning Staff Profile...' : 'Complete Staff Provisioning'}
              </button>

            </form>
          </div>

        ) : activeTab === 'STAFF' ? (
          
          /* STAFF DIRECTORY VIEW */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm overflow-hidden animate-slide-in">
            <div className="p-4 border-b border-slate-150 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-850 dark:text-white font-display">Active Municipal Staff Directory</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => exportToCSV(staffUsers, ['name', 'role', 'email', 'phone', 'wardId', 'departmentId'], 'StaffDirectory')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-205 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-[10px] font-bold rounded-lg transition-all flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Export CSV</span>
                </button>
                <button 
                  onClick={loadStaffList}
                  className="p-1.5 text-slate-450 hover:text-slate-850 dark:hover:text-white transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto text-xs">
              <table className="min-w-full divide-y divide-slate-150 dark:divide-slate-800 text-left">
                <thead className="bg-slate-50 dark:bg-slate-955 text-[10px] uppercase font-bold text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Staff Name</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Email</th>
                    <th className="px-6 py-3">Phone</th>
                    <th className="px-6 py-3">Assignment Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-855 text-slate-700 dark:text-slate-300">
                  {staffUsers.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{s.name}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded font-extrabold text-[8px] tracking-wide uppercase ${
                          s.role === 'ADMIN' ? 'bg-purple-100 text-purple-750' : 
                          s.role === 'OFFICER' ? 'bg-blue-100 text-blue-750' : 
                          'bg-amber-100 text-amber-750'
                        }`}>
                          {s.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[11px]">{s.email}</td>
                      <td className="px-6 py-4">{s.phone || 'Not provided'}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">
                        {s.role === 'OFFICER' 
                          ? (s.ward?.name || <span className="text-slate-400 dark:text-slate-600 italic">Global Ward Limit</span>)
                          : (s.department?.name || <span className="text-slate-400 dark:text-slate-600 italic">No Dept Link</span>)
                        }
                      </td>
                    </tr>
                  ))}
                  {staffUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-semibold">No staff directory registered in database.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        ) : (
          
          /* SYSTEM AUDIT LOGS VIEW */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm overflow-hidden animate-slide-in">
            <div className="p-4 border-b border-slate-150 dark:border-slate-850 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-850 dark:text-white font-display">Municipal Activity Logs</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => exportToCSV(auditLogs, ['action', 'details', 'actorId', 'createdAt'], 'SystemAuditLogs')}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-205 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-[10px] font-bold rounded-lg transition-all flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Export CSV</span>
                </button>
                <button 
                  onClick={loadAuditLogs}
                  disabled={logsLoading}
                  className="p-1.5 text-slate-450 hover:text-slate-850 dark:hover:text-white transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto text-xs">
              <table className="min-w-full divide-y divide-slate-150 dark:divide-slate-800 text-left">
                <thead className="bg-slate-50 dark:bg-slate-955 text-[10px] uppercase font-bold text-slate-405">
                  <tr>
                    <th className="px-6 py-3">Log Action</th>
                    <th className="px-6 py-3">Details</th>
                    <th className="px-6 py-3">Actor / Submitter</th>
                    <th className="px-6 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-855 text-slate-700 dark:text-slate-350">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors">
                      <td className="px-6 py-4 font-extrabold text-slate-900 dark:text-white uppercase tracking-wider text-[10px] font-mono">
                        {log.action}
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate">{log.details || 'No details provided'}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">
                        {log.actor ? `${log.actor.name} (${log.actor.role})` : 'System Agent'}
                      </td>
                      <td className="px-6 py-4 font-mono text-[10.5px] text-slate-400">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400 font-semibold">No audit logs registered yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        )}

      </main>
    </div>
  );
};
