import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';
import { Shield, Mail, Lock, Phone, User, Check, Key, Eye, EyeOff, MapPin, Building, Sparkles, AlertCircle } from 'lucide-react';
import { showToast } from '../components/ui/Toast';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register, user } = useAuth();
  
  // Registration form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [wardId, setWardId] = useState('');
  
  const [wards, setWards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Fetch wards dropdown
  useEffect(() => {
    const fetchWards = async () => {
      try {
        const data = await adminService.getWards();
        setWards(data.wards || []);
      } catch (err) {
        console.error('Failed to load wards for registration dropdown:', err);
      }
    };
    fetchWards();
  }, []);

  // Redirect if logged in
  useEffect(() => {
    if (user) {
      navigate('/citizen/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!wardId) {
      setError('Please select your residential ward.');
      showToast('Please select your residential ward.', 'warning');
      setLoading(false);
      return;
    }

    try {
      await register({
        name,
        email,
        phone,
        password,
        address,
        city,
        state,
        pinCode,
        wardId: parseInt(wardId)
      });
      showToast('Registration successful! Welcome to the Smart City portal.', 'success');
      navigate('/citizen/dashboard');
    } catch (err: any) {
      const errMsg = err.message || 'Registration failed. Please check field validation errors.';
      setError(errMsg);
      showToast(errMsg, 'error');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-900 text-white font-sans overflow-hidden">
      
      {/* LEFT SPLIT PANEL: Info & Mission branding */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-cover bg-center relative bg-[radial-gradient(ellipse_at_center,rgba(30,41,59,1),rgba(15,23,42,1))]">
        <div className="absolute inset-0 bg-govblue-950/20 backdrop-blur-[2px]"></div>
        <div className="relative z-10 flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-govblue-600 to-sky-400 flex items-center justify-center shadow-lg">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold font-display tracking-tight text-white leading-none">
              SMART CITY MISSION
            </h1>
            <span className="text-[9px] text-sky-300 font-bold tracking-widest uppercase">
              Govt. Grievance Core
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg my-auto">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-sky-900/50 text-sky-300 border border-sky-800">
            <Sparkles className="w-3 h-3 mr-1 text-sky-400" />
            Citizen Grievance Workspace
          </span>
          <h2 className="text-4xl font-extrabold font-display leading-tight">
            Register and Co-manage Community Safety
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Create an account to submit complaints, access interactive maps, scanned duplicates summaries, and track chronological responder updates.
          </p>
          <div className="flex items-center space-x-4 text-xs text-slate-400">
            <div className="flex items-center space-x-1.5">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>Verify OTP Login</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <Check className="w-4 h-4 text-emerald-500" />
              <span>PDF Receipt Exports</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex justify-between items-center text-xs text-slate-500 border-t border-slate-800 pt-4">
          <p>&copy; 2026 Smart City Corporation</p>
        </div>
      </div>

      {/* RIGHT SPLIT PANEL: Registration Form */}
      <div className="flex flex-col justify-center p-6 sm:p-12 bg-slate-950 overflow-y-auto">
        <div className="max-w-xl w-full mx-auto space-y-6 animate-slide-in">
          
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div 
              onClick={() => navigate('/')}
              className="lg:hidden cursor-pointer w-12 h-12 rounded-xl bg-gradient-to-tr from-govblue-600 to-sky-400 flex items-center justify-center shadow-lg mb-4"
            >
              <Shield className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight font-display">
              Citizen Registration
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Join the Smart City mission and file grievances in your area.
            </p>
          </div>

          {error && (
            <div className="p-3.5 bg-red-950/40 border border-red-800/40 text-red-400 rounded-xl text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Full Name *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Email Address *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Mobile Number</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type="tel"
                    placeholder="10 digit number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Password *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-500" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Residential Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MapPin className="h-4 w-4 text-slate-500" />
                </div>
                <input
                  type="text"
                  placeholder="Street name, landmark details"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">City</label>
                <input
                  type="text"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="block w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">State</label>
                <input
                  type="text"
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="block w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">PIN Code</label>
                <input
                  type="text"
                  placeholder="6-digit PIN"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="block w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Select Residential Ward *</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building className="h-4 w-4 text-slate-500" />
                </div>
                <select
                  required
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  <option value="" disabled>-- Select Ward Zone --</option>
                  {wards.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-govblue-600 hover:bg-govblue-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all scale-100 hover:scale-[1.01] flex items-center justify-center space-x-2"
            >
              {loading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
              <span>{loading ? 'Creating Citizen Profile...' : 'Complete Citizen Registration'}</span>
            </button>
          </form>

          <div className="text-center text-xs text-slate-400">
            Already registered?{' '}
            <button 
              onClick={() => navigate('/login?role=CITIZEN')}
              className="text-sky-400 font-bold hover:underline"
            >
              Sign in here
            </button>
          </div>

          <div className="text-center">
            <button 
              onClick={() => navigate('/')}
              className="text-xs text-slate-500 hover:text-white transition-colors"
            >
              &larr; Back to Public Portal
            </button>
          </div>

        </div>
      </div>

    </div>
  );
};
