import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';
import { Shield, Mail, Lock, Phone, User, Check, Key, Eye, EyeOff, Sparkles, AlertCircle } from 'lucide-react';
import { showToast } from '../components/ui/Toast';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, user } = useAuth();
  
  // Set default tab from query param if provided
  const queryRole = searchParams.get('role')?.toUpperCase() as UserRole;
  const [activeRole, setActiveRole] = useState<UserRole>(queryRole || 'CITIZEN');

  // Input states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  
  // Custom interactive credentials states
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Two-Factor Auth for Staff/Admin
  const [show2FA, setShow2FA] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');

  const [citizenLoginMethod, setCitizenLoginMethod] = useState<'PASSWORD' | 'OTP'>('PASSWORD');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (user.role === 'CITIZEN') navigate('/citizen/dashboard');
      else if (user.role === 'OFFICER') navigate('/officer/dashboard');
      else if (user.role === 'RESPONDER') navigate('/responder/dashboard');
      else if (user.role === 'ADMIN') navigate('/admin/dashboard');
    }
  }, [user, navigate]);

  // Handle Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (activeRole === 'CITIZEN') {
        if (citizenLoginMethod === 'PASSWORD') {
          await login({ email, password });
          showToast('Welcome back to the Smart City Portal!', 'success');
        } else {
          // Simulated OTP Verification
          if (!otpSent) {
            if (!phone) throw new Error('Please enter your mobile number.');
            setOtpLoading(true);
            setTimeout(() => {
              setOtpSent(true);
              setOtpLoading(false);
              showToast('Verification OTP sent successfully! (Demo use "1234")', 'info');
            }, 1000);
            return;
          } else {
            if (otpCode !== '123456' && otpCode !== '1234') {
              throw new Error('Invalid OTP Code. Use "1234" for the demo.');
            }
            await login({ email: 'citizen.ganesh@gmail.com', password: 'Citizen@123' });
            showToast('OTP verified. Logged in successfully!', 'success');
          }
        }
      } else {
        // Staff 2FA gate
        if (!show2FA) {
          setShow2FA(true);
          setLoading(false);
          showToast('Multi-factor authorization code required.', 'warning');
          return;
        } else {
          await login({ email, password });
          setShow2FA(false);
          showToast('Welcome back, staff member!', 'success');
        }
      }
    } catch (err: any) {
      const errMsg = err.message || 'Login failed. Please check credentials.';
      setError(errMsg);
      showToast(errMsg, 'error');
      setLoading(false);
    }
  };

  // Helper: auto-fill credentials for demo ease
  const autoFillDemo = (role: UserRole) => {
    setError('');
    setShow2FA(false);
    setOtpSent(false);
    if (role === 'ADMIN') {
      setEmail('admin@smartcity.gov');
      setPassword('Admin@123');
    } else if (role === 'OFFICER') {
      setEmail('officer.kumar@smartcity.gov');
      setPassword('Officer@123');
    } else if (role === 'RESPONDER') {
      setEmail('roads.responder@smartcity.gov');
      setPassword('Responder@123');
    } else {
      setEmail('citizen.ganesh@gmail.com');
      setPassword('Citizen@123');
      setPhone('9876543217');
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-900 text-white font-sans overflow-hidden">
      
      {/* LEFT SPLIT PANEL: Government Branding & Smart City Mission info */}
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
            Empowering Public Accountability
          </span>
          <h2 className="text-4xl font-extrabold font-display leading-tight">
            Neural Civic Redressal & Live Response Mapping
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Secure enterprise node for city administrators, field responders, and citizens. Built on Prisma schema models, custom Leaflet mapping, and advanced Gemini AI duplicate indicators.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800">
            <div>
              <span className="text-xs font-bold text-sky-400 block">AI Dispatched</span>
              <span className="text-xs text-slate-400">Automatic priority & ward routing</span>
            </div>
            <div>
              <span className="text-xs font-bold text-sky-400 block">Telemetry Logs</span>
              <span className="text-xs text-slate-400">Encrypted action audits & logs</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex justify-between items-center text-xs text-slate-500 border-t border-slate-800 pt-4">
          <p>&copy; 2026 Smart City Corporation</p>
          <div className="flex space-x-4">
            <a href="#" className="hover:text-slate-350">Privacy Policy</a>
            <a href="#" className="hover:text-slate-350">Terms</a>
          </div>
        </div>
      </div>

      {/* RIGHT SPLIT PANEL: Interactive Forms & Tabbed controls */}
      <div className="flex flex-col justify-center p-8 sm:p-12 md:p-16 lg:p-20 bg-slate-950 relative overflow-y-auto">
        <div className="max-w-md w-full mx-auto space-y-8 animate-slide-in">
          
          {/* Logo & Header for Mobile/Responsive rendering */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <div 
              onClick={() => navigate('/')}
              className="lg:hidden cursor-pointer w-12 h-12 rounded-xl bg-gradient-to-tr from-govblue-600 to-sky-400 flex items-center justify-center shadow-lg mb-4"
            >
              <Shield className="w-7 h-7 text-white" />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight font-display">
              Municipal Portal Login
            </h2>
            <p className="mt-1.5 text-xs text-slate-400 font-medium">
              Grievance Redressal and AI Operations Console
            </p>
          </div>

          {/* Role Navigation Segment Tabs */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
            {(['CITIZEN', 'OFFICER', 'RESPONDER', 'ADMIN'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setActiveRole(role);
                  autoFillDemo(role);
                }}
                className={`flex-1 text-[10px] sm:text-xs font-bold py-2.5 rounded-lg transition-all ${
                  activeRole === role
                    ? 'bg-govblue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {role}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-3.5 bg-red-950/40 border border-red-800/40 text-red-400 rounded-xl text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form Area */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {activeRole === 'CITIZEN' && (
              <div className="flex space-x-4 border-b border-slate-900 pb-3 mb-2 text-xs">
                <button
                  type="button"
                  onClick={() => setCitizenLoginMethod('PASSWORD')}
                  className={`pb-1 font-bold transition-all ${citizenLoginMethod === 'PASSWORD' ? 'text-sky-400 border-b-2 border-sky-400' : 'text-slate-500'}`}
                >
                  Password Login
                </button>
                <button
                  type="button"
                  onClick={() => setCitizenLoginMethod('OTP')}
                  className={`pb-1 font-bold transition-all ${citizenLoginMethod === 'OTP' ? 'text-sky-400 border-b-2 border-sky-400' : 'text-slate-500'}`}
                >
                  Mobile OTP Login
                </button>
              </div>
            )}

            {show2FA ? (
              /* Two-Factor Authentication Prompt */
              <div className="space-y-4">
                <div className="p-4 bg-govblue-950/30 border border-govblue-900 rounded-xl text-center">
                  <span className="text-xs text-sky-350 font-bold block mb-1">🔒 Two-Factor Challenge Required</span>
                  <p className="text-[10px] text-slate-400">A verification code has been dispatched to your corporate credential.</p>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Key className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="6-Digit Verification Code"
                    value={twoFaCode}
                    onChange={(e) => setTwoFaCode(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>
                <div className="flex justify-between items-center text-xs pt-1">
                  <button 
                    type="button"
                    onClick={() => setShow2FA(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    &larr; Go Back
                  </button>
                  <span className="text-slate-500 font-bold uppercase text-[9px]">Demo: Use any 6 digits</span>
                </div>
              </div>
            ) : citizenLoginMethod === 'OTP' && activeRole === 'CITIZEN' ? (
              /* Citizen Mobile OTP Form */
              <div className="space-y-4">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Phone className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                  <input
                    type="tel"
                    required
                    disabled={otpSent}
                    placeholder="Mobile Contact Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-50"
                  />
                </div>

                {otpSent && (
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Key className="h-4.5 w-4.5 text-slate-500" />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="One-Time PIN Code (use 1234)"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                  </div>
                )}
              </div>
            ) : (
              /* Password Form */
              <div className="space-y-4">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Account Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center space-x-2 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded text-sky-500 bg-slate-900 border-slate-800 focus:ring-sky-500"
                    />
                    <span className="text-slate-400">Remember me</span>
                  </label>
                  <button 
                    type="button"
                    onClick={() => showToast('Password reset link dispatched via demo logs!', 'info')}
                    className="text-sky-400 font-bold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otpLoading}
              className="w-full py-2.5 bg-govblue-600 hover:bg-govblue-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all scale-100 hover:scale-[1.01] flex items-center justify-center space-x-2"
            >
              {loading || otpLoading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
              <span>
                {loading || otpLoading
                  ? 'Authorizing Session...'
                  : activeRole === 'CITIZEN' && citizenLoginMethod === 'OTP' && !otpSent
                  ? 'Send OTP Code'
                  : show2FA
                  ? 'Complete Multi-Factor Auth'
                  : 'Log In'}
              </span>
            </button>
          </form>

          {/* Seeded credentials grid */}
          <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl space-y-2">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Seeded Demo Credentials</span>
            <div className="grid grid-cols-2 gap-2 text-[9px] font-semibold text-slate-400">
              <button 
                onClick={() => { setActiveRole('CITIZEN'); autoFillDemo('CITIZEN'); }}
                className="py-1 px-2 border border-slate-800 rounded-lg hover:border-sky-500/50 hover:text-white transition-all text-left"
              >
                Citizen Portal
              </button>
              <button 
                onClick={() => { setActiveRole('OFFICER'); autoFillDemo('OFFICER'); }}
                className="py-1 px-2 border border-slate-800 rounded-lg hover:border-sky-500/50 hover:text-white transition-all text-left"
              >
                Officer Portal
              </button>
              <button 
                onClick={() => { setActiveRole('RESPONDER'); autoFillDemo('RESPONDER'); }}
                className="py-1 px-2 border border-slate-800 rounded-lg hover:border-sky-500/50 hover:text-white transition-all text-left"
              >
                Responder Portal
              </button>
              <button 
                onClick={() => { setActiveRole('ADMIN'); autoFillDemo('ADMIN'); }}
                className="py-1 px-2 border border-slate-800 rounded-lg hover:border-sky-500/50 hover:text-white transition-all text-left"
              >
                Super Admin
              </button>
            </div>
          </div>

          {activeRole === 'CITIZEN' && (
            <div className="text-center text-xs text-slate-400 pt-2">
              Don't have an account?{' '}
              <button 
                onClick={() => navigate('/register')}
                className="text-sky-400 font-bold hover:underline"
              >
                Register as Citizen
              </button>
            </div>
          )}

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
