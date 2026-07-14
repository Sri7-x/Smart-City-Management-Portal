import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { 
  Shield, CheckCircle, Clock, ListFilter, MapPin, Eye, Moon, Sun, 
  AlertTriangle, ArrowRight, Activity, Cpu, Users, Award, 
  MessageSquare, HelpCircle, Phone, Mail, Globe, Map, Sparkles
} from 'lucide-react';
import { analyticsService } from '../services/api';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon issues in React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const createCustomMarker = (severity: string) => {
  const color = 
    severity === 'CRITICAL' ? '#ef4444' : // Red
    severity === 'HIGH' ? '#f97316' :     // Orange
    severity === 'MEDIUM' ? '#eab308' :   // Yellow
    '#3b82f6';                            // Blue

  return new L.DivIcon({
    html: `<div style="background-color: ${color}; width: 14px; height: 14px; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 8px ${color}"></div>`,
    className: 'custom-leaflet-marker',
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
};

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [stats, setStats] = useState({
    totalComplaints: 1450,
    activeComplaints: 84,
    resolvedToday: 12,
    pendingReview: 14,
    avgResolutionTime: 22.4
  });
  const [heatmapPoints, setHeatmapPoints] = useState<any[]>([]);
  const [liveFeed, setLiveFeed] = useState<any[]>([]);
  
  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    const isDark = document.body.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
    document.body.classList.toggle('dark');
    setDarkMode(!darkMode);
  };

  useEffect(() => {
    const fetchPublicData = async () => {
      try {
        const statsRes = await analyticsService.getSummary();
        if (statsRes && statsRes.stats) {
          setStats(statsRes.stats);
        }

        const mapRes = await analyticsService.getHeatmap();
        if (mapRes && mapRes.coordinates) {
          setHeatmapPoints(mapRes.coordinates);
          const sortedFeed = [...mapRes.coordinates]
            .sort(() => 0.5 - Math.random())
            .slice(0, 5);
          setLiveFeed(sortedFeed);
        }
      } catch (err) {
        console.error('Failed to fetch landing stats/heatmap:', err);
        setHeatmapPoints([
          { id: '1', title: 'Pothole on Gandhi Road', lat: 13.0063, lng: 80.2574, category: 'Road Damage', severity: 'CRITICAL', status: 'SUBMITTED' },
          { id: '2', title: 'Drainage overflow near bus stand', lat: 13.0827, lng: 80.2707, category: 'Drainage', severity: 'HIGH', status: 'ASSIGNED' },
          { id: '3', title: 'Street light broken', lat: 13.0405, lng: 80.2337, category: 'Street Light', severity: 'LOW', status: 'RESOLVED' }
        ]);
        setLiveFeed([
          { id: '1', title: 'Pothole on Gandhi Road', category: 'Road Damage', severity: 'CRITICAL', status: 'SUBMITTED' },
          { id: '2', title: 'Drainage overflow near bus stand', category: 'Drainage', severity: 'HIGH', status: 'ASSIGNED' }
        ]);
      }
    };

    fetchPublicData();
  }, []);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSuccess(true);
    setContactName('');
    setContactEmail('');
    setContactMsg('');
    setTimeout(() => setContactSuccess(false), 4000);
  };

  const faqData = [
    {
      q: 'How does the Gemini AI classification work?',
      a: 'When a citizen files a complaint, our backend passes the text description to Google Gemini AI. The model automatically classifies the category, maps the severity level, generates prioritizations, and cross-references nearby issues to detect duplicate reporting.'
    },
    {
      q: 'Is there mobile support for reporting complaints?',
      a: 'Yes, the portal is fully mobile responsive. Citizens can use their smartphone browser to submit complaints, pick GPS locations on the map, and attach real-time photo proofs using their camera.'
    },
    {
      q: 'What happens in a safety emergency?',
      a: 'Flagging a complaint as a "Safety Emergency" dynamically raises its prioritization index. It immediately fires alert protocols to the dedicated department responders via Socket.io and raises dispatcher flags in the officer dashboard.'
    },
    {
      q: 'How are departments assigned to issues?',
      a: 'Our smart dispatcher recommends departments (e.g. Roads, Water and Sanitation, Public Utilities) based on content scanning. Officers review these guidelines and assign tasks to responder teams with a single click.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300">
      
      {/* 1. GOVERNMENT EMBLEM HEADER BAR */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-govblue-800 via-govblue-600 to-sky-500 flex items-center justify-center shadow-lg transition-transform hover:scale-105">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold font-display tracking-tight text-govblue-900 dark:text-white leading-none">
                SMART CITY MISSION
              </h1>
              <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold tracking-widest uppercase mt-0.5 block">
                Grievance AI Portal
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
              title="Toggle Dark Mode"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5" />}
            </button>
            <button 
              onClick={() => navigate('/login')}
              className="px-4.5 py-2 text-xs sm:text-sm font-bold text-white bg-govblue-600 hover:bg-govblue-500 rounded-xl shadow-md transition-all scale-100 hover:scale-[1.02]"
            >
              Access Portal
            </button>
            <button 
              onClick={() => navigate('/register')}
              className="hidden md:inline-block px-4.5 py-2 text-xs sm:text-sm font-bold text-govblue-700 dark:text-sky-300 border border-govblue-300 dark:border-govblue-700 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-xl transition-all"
            >
              Citizen Sign Up
            </button>
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden py-20 lg:py-28 bg-gradient-to-b from-slate-100 to-slate-50 dark:from-slate-900/50 dark:to-slate-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_-20%,rgba(14,165,233,0.15),rgba(255,255,255,0))]"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Hero Content */}
          <div className="space-y-6 text-center lg:text-left animate-slide-in">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-semibold bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-sky-500 animate-pulse" />
              Empowered by Google Gemini AI
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight font-display">
              Smart Grievance <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-govblue-600 dark:from-sky-400 dark:to-sky-300">Management Mission</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Empowering citizens to build safer cities. Report issues instantly, monitor live coordinates via Leaflet GIS maps, and experience auto-routing workflows parsed by neural classification models.
            </p>
            <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-4">
              <button 
                onClick={() => navigate('/login?role=CITIZEN')}
                className="px-6 py-3.5 font-bold text-white bg-gradient-to-r from-govblue-600 to-sky-500 hover:from-govblue-700 hover:to-sky-600 rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center space-x-2"
              >
                <span>Report Grievance Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button 
                onClick={() => navigate('/login')}
                className="px-6 py-3.5 font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl shadow-sm transition-all"
              >
                Officer Dashboard Access
              </button>
            </div>
          </div>

          {/* Smart City Visual Grid */}
          <div className="grid grid-cols-2 gap-4 animate-fade-in">
            <div className="space-y-4">
              <div className="bg-gradient-to-tr from-sky-500 to-sky-400 p-8 rounded-2xl text-white shadow-lg transform hover:-translate-y-1 transition-transform">
                <Globe className="w-8 h-8 mb-3" />
                <h4 className="font-bold text-sm font-display uppercase tracking-wider">Live GIS Map</h4>
                <p className="text-[10px] text-sky-100 mt-1">Real-time coordinates mapped on high-contrast overlays.</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-md transform hover:-translate-y-1 transition-transform">
                <Cpu className="w-8 h-8 text-indigo-500 mb-3" />
                <h4 className="font-bold text-sm font-display uppercase tracking-wider text-slate-900 dark:text-white">AI Diagnostics</h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Instant prioritization parsing and classification.</p>
              </div>
            </div>
            <div className="space-y-4 pt-8">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-md transform hover:-translate-y-1 transition-transform">
                <Users className="w-8 h-8 text-emerald-500 mb-3" />
                <h4 className="font-bold text-sm font-display uppercase tracking-wider text-slate-900 dark:text-white">Direct Dispatch</h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Forwarding notifications immediately to field units.</p>
              </div>
              <div className="bg-gradient-to-br from-govblue-900 to-govblue-700 p-8 rounded-2xl text-white shadow-lg transform hover:-translate-y-1 transition-transform">
                <Activity className="w-8 h-8 text-sky-400 mb-3" />
                <h4 className="font-bold text-sm font-display uppercase tracking-wider">Audit logs</h4>
                <p className="text-[10px] text-slate-200 mt-1">Accountability updates and timeline sign-offs.</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. CORE STATISTICS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -translate-y-12 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Logged', value: stats.totalComplaints, color: 'text-sky-600 dark:text-sky-400', icon: Eye },
            { label: 'Active Grievances', value: stats.activeComplaints, color: 'text-amber-600 dark:text-amber-500', icon: AlertTriangle },
            { label: 'Resolved Today', value: stats.resolvedToday, color: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle },
            { label: 'AI Review Queue', value: stats.pendingReview, color: 'text-purple-600 dark:text-purple-400', icon: Cpu },
            { label: 'Avg Resolution Speed', value: `${stats.avgResolutionTime} hrs`, color: 'text-blue-600 dark:text-blue-400', icon: Clock }
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-md transition-all hover:scale-[1.01]">
                <div className={`p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 ${stat.color}`}>
                  <Icon className="w-5.5 h-5.5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold font-display leading-tight">{stat.value}</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. WORKFLOW: HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h3 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white">Workflow Pipeline</h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2">
            The automated cycle of civic grievance monitoring and resolution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
          {[
            { step: '01', title: 'File Complaint', desc: 'Citizen inputs photos, coordinates, and description of the hazard.' },
            { step: '02', title: 'AI Processing', desc: 'Gemini analyzes priority index, checks for duplicates, and tags categories.' },
            { step: '03', title: 'Officer Assign', desc: 'Municipal officers authorize tasks and dispatch specific responders.' },
            { step: '04', title: 'Field Redressal', desc: 'Responders accept orders, log timeline proof, and resolve the issue.' }
          ].map((w, idx) => (
            <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm relative transition-all hover:shadow-md">
              <span className="text-3xl font-extrabold text-govblue-600/10 dark:text-sky-500/10 font-display absolute top-4 right-4">{w.step}</span>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider mb-2">{w.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. PUBLIC GIS MAP & LIVE TRACKING */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Leaflet GIS Map */}
        <div className="lg:col-span-2 flex flex-col space-y-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white font-display">
              Public Safety GIS Live Grid
            </h3>
            <p className="text-xs text-slate-550 dark:text-slate-400">
              Interactive map pins representing logged complaints. Click individual markers to review details.
            </p>
          </div>

          <div className="h-[400px] relative rounded-2xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-800">
            <MapContainer 
              center={[13.04, 80.25]} 
              zoom={12} 
              style={{ width: '100%', height: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              {heatmapPoints.map((p) => (
                <Marker 
                  key={p.id} 
                  position={[p.lat, p.lng]} 
                  icon={createCustomMarker(p.severity)}
                >
                  <Popup>
                    <div className="p-1 max-w-[200px] text-slate-900">
                      <h4 className="font-bold text-xs mb-1">{p.title}</h4>
                      <p className="text-[10px] text-slate-550 mb-2">Category: {p.category}</p>
                      <div className="flex items-center justify-between text-[9px]">
                        <span className={`px-1.5 py-0.5 rounded font-bold uppercase ${
                          p.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                          p.severity === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                          p.severity === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>{p.severity}</span>
                        <span className="font-bold text-slate-500">{p.status}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </div>

        {/* Right Side: Live Updates Feed */}
        <div className="flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
                Real-Time Ticker
              </h3>
              <p className="text-xs text-slate-400">
                Latest submissions mapped across ward boundaries.
              </p>
            </div>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[320px] pr-2 scrollbar-none">
            {liveFeed.map((feed, index) => (
              <div 
                key={feed.id || index}
                className="p-3 bg-slate-50 dark:bg-slate-950/40 rounded-xl hover:border-govblue-300 dark:hover:border-govblue-800 border border-slate-100 dark:border-slate-800/80 transition-all flex flex-col space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold text-govblue-600 dark:text-sky-400 uppercase tracking-wide">
                    {feed.category}
                  </span>
                  <span className="text-[9px] text-slate-400">{feed.id || 'SCM-2026-0001'}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                  {feed.title}
                </h4>
                <div className="flex justify-between items-center text-[9px] pt-1">
                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                    feed.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-500' :
                    feed.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-500' :
                    feed.severity === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500' :
                    'bg-blue-500/10 text-blue-500'
                  }`}>
                    {feed.severity || 'MEDIUM'}
                  </span>
                  <span className="text-slate-400 font-bold uppercase text-[8px]">{feed.status}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button 
              onClick={() => navigate('/login?role=CITIZEN')}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-1"
            >
              <span>Verify & Track Grievance Statuses</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </section>

      {/* 6. COMPARATIVE BENEFITS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-slate-100 dark:bg-slate-900/30 rounded-3xl grid grid-cols-1 md:grid-cols-2 gap-8 shadow-inner">
        <div className="p-6 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950 flex items-center justify-center text-sky-600 dark:text-sky-400 shadow">
            <Users className="w-5.5 h-5.5" />
          </div>
          <h4 className="text-lg font-bold font-display text-slate-900 dark:text-white">For Citizens</h4>
          <ul className="space-y-3 text-xs text-slate-550 dark:text-slate-400 leading-relaxed">
            <li className="flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /><span>Simulated Mobile OTP and email login capabilities.</span></li>
            <li className="flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /><span>6-Step wizard containing drag-and-drop file inputs and Leaflet location pickers.</span></li>
            <li className="flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /><span>Download PDF official submission receipts and track real-time progression.</span></li>
          </ul>
        </div>
        <div className="p-6 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-govblue-100 dark:bg-govblue-900 flex items-center justify-center text-govblue-600 dark:text-sky-300 shadow">
            <Award className="w-5.5 h-5.5" />
          </div>
          <h4 className="text-lg font-bold font-display text-slate-900 dark:text-white">For Municipal Officers & Responders</h4>
          <ul className="space-y-3 text-xs text-slate-550 dark:text-slate-400 leading-relaxed">
            <li className="flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /><span>Automatic Gemini AI priority, severity, and duplicate warning analytics.</span></li>
            <li className="flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /><span>Analytical chart modules reporting performance telemetry and ward distribution.</span></li>
            <li className="flex items-start space-x-2"><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" /><span>Assigned work queues for departments with uploadable completed proof panels.</span></li>
          </ul>
        </div>
      </section>

      {/* 7. FAQ ACCORDION SECTION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <HelpCircle className="w-10 h-10 text-sky-500 mx-auto mb-2" />
          <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-white">Frequently Asked Questions</h3>
          <p className="text-xs text-slate-500 mt-1">Frequently asked questions regarding civic redressal operations.</p>
        </div>

        <div className="space-y-4">
          {faqData.map((faq, idx) => {
            const isActive = activeFaq === idx;
            return (
              <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm transition-all">
                <button
                  onClick={() => setActiveFaq(isActive ? null : idx)}
                  className="w-full p-5 text-left flex justify-between items-center text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors focus:outline-none"
                >
                  <span>{faq.q}</span>
                  <span className="text-lg leading-none">{isActive ? '−' : '+'}</span>
                </button>
                {isActive && (
                  <div className="p-5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-550 dark:text-slate-400 leading-relaxed bg-slate-50/50 dark:bg-slate-950/20">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. CONTACT US SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8 border-t border-slate-200 dark:border-slate-800/80">
        
        {/* Contact info details */}
        <div className="lg:col-span-1 space-y-6">
          <div>
            <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white">Corporate Helpdesk</h3>
            <p className="text-xs text-slate-500 mt-1">Reach out to our municipal support directories directly.</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center space-x-3 text-xs">
              <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500"><Phone className="w-4 h-4" /></div>
              <div>
                <p className="font-bold text-slate-400">Emergency Call</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">+91 (44) 2530 0000</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500"><Mail className="w-4 h-4" /></div>
              <div>
                <p className="font-bold text-slate-400">Email Address</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">support.smartcity@gov.in</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500"><MapPin className="w-4 h-4" /></div>
              <div>
                <p className="font-bold text-slate-400">HQ Location</p>
                <p className="font-semibold text-slate-800 dark:text-slate-200">Rippon Building Complex, Chennai, India</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Input Form */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white font-display mb-4 uppercase tracking-wider">Send Inquiry Message</h4>
          {contactSuccess && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-semibold mb-4">
              Thank you! Your message has been received. Our support team will respond shortly.
            </div>
          )}
          <form onSubmit={handleContactSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Your Name</label>
                <input 
                  type="text" 
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="John Doe" 
                  className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-govblue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="email@example.com" 
                  className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-govblue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Message details</label>
              <textarea 
                required
                rows={3}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Write your feedback or support ticket details..." 
                className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-govblue-500"
              />
            </div>
            <button 
              type="submit"
              className="px-5 py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
            >
              Submit Ticket
            </button>
          </form>
        </div>

      </section>

      {/* 9. FOOTER BAR */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 space-y-4 md:space-y-0">
          <div className="flex items-center space-x-2">
            <Shield className="w-5 h-5 text-govblue-600" />
            <span className="font-bold text-slate-700 dark:text-slate-300">Smart City Grievance Redressal Mission &copy; 2026</span>
          </div>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-govblue-600">Privacy Policy</a>
            <a href="#" className="hover:text-govblue-600">Terms of Use</a>
            <a href="#" className="hover:text-govblue-600">Sitemap</a>
            <a href="#" className="hover:text-govblue-600">Corporate Portal</a>
          </div>
        </div>
      </footer>

    </div>
  );
};
