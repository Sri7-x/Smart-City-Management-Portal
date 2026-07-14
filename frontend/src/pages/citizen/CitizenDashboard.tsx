import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { complaintService, adminService } from '../../services/api';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { 
  FileText, PlusCircle, History, LogOut, User, Bell, MapPin, 
  Upload, Film, AlertTriangle, ShieldCheck, Shield, Mail, Send, CheckCircle2, ChevronRight,
  Check, ArrowRight, ArrowLeft, Camera, Image as ImageIcon, Map, Trash2, Eye, Sparkles
} from 'lucide-react';
import { showToast } from '../../components/ui/Toast';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet icons
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const CATEGORIES = [
  'Road Damage', 'Water Leakage', 'Drainage', 'Garbage', 'Street Light', 
  'Electric Pole', 'Traffic Signal', 'Illegal Parking', 'Public Safety', 
  'Tree Fallen', 'Flooding', 'Pollution', 'Noise Complaint', 'Encroachment', 
  'Government Property Damage', 'Public Transport', 'Animal Issue', 'Other'
];

const MapPicker: React.FC<{ onPick: (lat: number, lng: number) => void }> = ({ onPick }) => {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const CitizenDashboard: React.FC = () => {
  const { user, logout, notifications, markNotificationRead } = useAuth();
  const navigate = useNavigate();

  // Navigation states
  const [activeTab, setActiveTab] = useState<'NEW' | 'HISTORY'>('NEW');
  const [showNotifications, setShowNotifications] = useState(false);

  // Form Steps Wizard State (1 to 6)
  const [formStep, setFormStep] = useState(1);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [landmark, setLandmark] = useState('');
  const [wardId, setWardId] = useState('');
  const [latitude, setLatitude] = useState(13.0063); // Chennai default
  const [longitude, setLongitude] = useState(80.2574);
  const [contactMethod, setContactMethod] = useState('EMAIL');
  const [isEmergency, setIsEmergency] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  
  // File attachments
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);

  // Data collections
  const [wards, setWards] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  
  // Loading & Submission response feedback
  const [formLoading, setFormLoading] = useState(false);
  const [submitSuccessData, setSubmitSuccessData] = useState<any | null>(null);
  const [error, setError] = useState('');

  // AI Keyword Tag suggestion
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);

  // Fetch initial wards & history
  useEffect(() => {
    const loadWards = async () => {
      try {
        const res = await adminService.getWards();
        setWards(res.wards || []);
        if (res.wards && res.wards.length > 0 && user) {
          setWardId(user.wardId?.toString() || res.wards[0].id.toString());
        }
      } catch (err) {
        console.error('Failed to load wards:', err);
      }
    };
    loadWards();
    loadHistory();
  }, [user]);

  // Live Scan text to suggest categories
  useEffect(() => {
    if (!description.trim()) {
      setSuggestedTags([]);
      return;
    }
    const txt = description.toLowerCase();
    const suggested: string[] = [];
    if (txt.includes('pothole') || txt.includes('road') || txt.includes('street')) suggested.push('Road Damage');
    if (txt.includes('drain') || txt.includes('water') || txt.includes('leak')) suggested.push('Water Leakage', 'Drainage');
    if (txt.includes('garbage') || txt.includes('waste') || txt.includes('smell')) suggested.push('Garbage');
    if (txt.includes('light') || txt.includes('dark')) suggested.push('Street Light');
    if (txt.includes('flood') || txt.includes('rain')) suggested.push('Flooding');
    
    setSuggestedTags(suggested.slice(0, 3));
  }, [description]);

  const loadHistory = async () => {
    try {
      const res = await complaintService.getAll();
      setComplaints(res.complaints || []);
    } catch (err) {
      console.error('Failed to load complaints history:', err);
    }
  };

  const handleMapPick = (lat: number, lng: number) => {
    setLatitude(parseFloat(lat.toFixed(6)));
    setLongitude(parseFloat(lng.toFixed(6)));
    showToast('GPS coordinates updated successfully.', 'info');
  };

  // Browser Geolocation Detector
  const handleGPSAutoDetect = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    showToast('Detecting location coordinates...', 'info');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(parseFloat(pos.coords.latitude.toFixed(6)));
        setLongitude(parseFloat(pos.coords.longitude.toFixed(6)));
        showToast('GPS coordinate matched successfully!', 'success');
      },
      (err) => {
        showToast('Failed to locate GPS. Please pick manually on the map.', 'warning');
      }
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      if (imageFiles.length + filesArray.length > 5) {
        showToast('You can attach a maximum of 5 images.', 'warning');
        return;
      }
      setImageFiles((prev) => [...prev, ...filesArray]);
      showToast(`${filesArray.length} image(s) added.`, 'success');
    }
  };

  const removeImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, idx) => idx !== index));
    showToast('Image removed.', 'info');
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setVideoFile(e.target.files[0]);
      showToast('Video attachment verified.', 'success');
    }
  };

  const removeVideo = () => {
    setVideoFile(null);
    showToast('Video attachment removed.', 'info');
  };

  // Simulated live camera snap
  const triggerCameraSnap = () => {
    showToast('Activating live camera simulation...', 'info');
    setTimeout(() => {
      // Create a mock text file that represents a captured image
      const mockFile = new File(['mock_camera_image'], `cam_snap_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setImageFiles((prev) => [...prev, mockFile]);
      showToast('Camera snapshot captured & attached!', 'success');
    }, 1500);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFormLoading(true);

    if (!wardId) {
      setError('Please select a local ward.');
      showToast('Please select a local ward.', 'warning');
      setFormLoading(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      formData.append('wardId', wardId);
      formData.append('landmark', landmark);
      formData.append('isEmergency', isEmergency.toString());
      formData.append('isAnonymous', isAnonymous.toString());
      formData.append('contactMethod', contactMethod);

      imageFiles.forEach((file) => {
        formData.append('images', file);
      });

      if (videoFile) {
        formData.append('video', videoFile);
      }

      const res = await complaintService.submit(formData);
      setSubmitSuccessData(res.complaint);
      showToast('Grievance registered and AI analyzed!', 'success');

      // Clear Form Fields
      setTitle('');
      setDescription('');
      setLandmark('');
      setImageFiles([]);
      setVideoFile(null);
      setIsEmergency(false);
      setIsAnonymous(false);
      setFormStep(6); // Forward to AI results screen

      loadHistory();
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to submit complaint. Verify fields.';
      setError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setFormLoading(false);
    }
  };

  // Stepper Header definitions
  const steps = [
    { num: 1, label: 'Profile' },
    { num: 2, label: 'Grievance' },
    { num: 3, label: 'Location' },
    { num: 4, label: 'Media' },
    { num: 5, label: 'Preview' },
    { num: 6, label: 'Dispatch' }
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
      
      {/* HEADER BAR */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm border-b border-slate-200 dark:border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-govblue-600 to-sky-500 flex items-center justify-center shadow-md">
              <Shield className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold font-display text-govblue-900 dark:text-white leading-none">
                SMART CITY CITIZEN HUB
              </h2>
              <span className="text-[9px] text-slate-500 font-bold tracking-wide uppercase mt-0.5 block">
                Welcome, {user?.name || 'Citizen'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            
            {/* Notifications Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                aria-label="Open notifications"
              >
                <Bell className="w-5 h-5" />
                {notifications.filter(n => !n.isRead).length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 border border-white dark:border-slate-950 rounded-full animate-ping"></span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-4 max-h-96 overflow-y-auto">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800 mb-2">
                    <span className="font-bold text-xs">Citizen Notifications</span>
                    <span className="text-[9px] text-sky-500 font-bold uppercase">Real-time</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No notifications yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {notifications.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.complaintId) navigate(`/citizen/track/${n.complaintId}`);
                          }}
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                            n.isRead 
                              ? 'bg-slate-50 dark:bg-slate-950/20 border-transparent text-slate-500' 
                              : 'bg-blue-50/50 dark:bg-blue-950/10 border-blue-100 dark:border-blue-900/30 text-slate-800 dark:text-slate-200 font-medium'
                          }`}
                        >
                          <p className="font-bold text-slate-900 dark:text-white">{n.title}</p>
                          <p className="text-[10px] mt-0.5 leading-relaxed">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button 
              onClick={() => { logout(); navigate('/login'); }}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex flex-col">
        
        {/* Navigation Tabs */}
        <div className="flex space-x-6 border-b border-slate-200 dark:border-slate-900 pb-4 mb-6">
          <button
            onClick={() => { setActiveTab('NEW'); setSubmitSuccessData(null); setFormStep(1); }}
            className={`flex items-center space-x-2 pb-2 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'NEW'
                ? 'border-govblue-600 text-govblue-700 dark:border-sky-400 dark:text-sky-300'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-250'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>File New Grievance</span>
          </button>
          <button
            onClick={() => { setActiveTab('HISTORY'); loadHistory(); }}
            className={`flex items-center space-x-2 pb-2 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'HISTORY'
                ? 'border-govblue-600 text-govblue-700 dark:border-sky-400 dark:text-sky-300'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-250'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Submission Records ({complaints.length})</span>
          </button>
        </div>

        {activeTab === 'NEW' ? (
          
          /* WIZARD SUBMISSION FORM */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 sm:p-8 shadow-sm flex-1 flex flex-col space-y-6">
            
            {/* Visual Stepper Timeline */}
            <div className="w-full flex justify-between items-center pb-6 border-b border-slate-100 dark:border-slate-800 overflow-x-auto whitespace-nowrap scrollbar-none">
              {steps.map((s) => {
                const isActive = formStep === s.num;
                const isCompleted = formStep > s.num;
                return (
                  <div key={s.num} className="flex items-center space-x-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-sm transition-all ${
                      isActive ? 'bg-sky-500 text-white ring-4 ring-sky-500/20' :
                      isCompleted ? 'bg-emerald-500 text-white' :
                      'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600'
                    }`}>
                      {isCompleted ? <Check className="w-4 h-4" /> : s.num}
                    </div>
                    <span className={`text-xs font-bold ${isActive ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-600'}`}>
                      {s.label}
                    </span>
                    {s.num < 6 && (
                      <span className="h-0.5 w-6 sm:w-12 bg-slate-200 dark:bg-slate-800 rounded mx-2"></span>
                    )}
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="p-3 bg-red-950/30 border border-red-800/40 text-red-400 rounded-xl text-xs font-medium">
                {error}
              </div>
            )}

            {/* STEP 1: CITIZEN DETAILS */}
            {formStep === 1 && (
              <div className="space-y-4 animate-slide-in flex-1">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-1">Confirm Profile Metadata</h4>
                  <p className="text-xs text-slate-400">The credentials below will be tagged as reporter context for this grievance.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-850">
                  <div className="text-xs">
                    <span className="font-bold text-slate-400 block mb-0.5">Reporter Name</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.name || 'Citizen User'}</span>
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-400 block mb-0.5">Verified Contact Email</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.email || 'N/A'}</span>
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-400 block mb-0.5">Contact Phone Number</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.phone || 'N/A'}</span>
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-400 block mb-0.5">Residential Ward Location</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.ward?.name || 'Assigned local boundary'}</span>
                  </div>
                </div>

                <div className="bg-blue-50/50 dark:bg-sky-950/20 p-4 border border-blue-100 dark:border-blue-900/40 rounded-xl text-xs text-slate-600 dark:text-sky-350 flex items-start space-x-2">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5 text-sky-500" />
                  <p className="leading-relaxed">
                    Under smart city directives, whistleblower privacy is protected. Activating the "Anonymous submission" toggle in Step 5 excludes personal identifiers from standard responder work orders.
                  </p>
                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setFormStep(2)}
                    className="px-6 py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1"
                  >
                    <span>Proceed to Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: COMPLAINT DETAILS */}
            {formStep === 2 && (
              <div className="space-y-4 animate-slide-in flex-1">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-1">Grievance Information</h4>
                  <p className="text-xs text-slate-400">Describe the specific incident in detail. Neural processing tools run live matching categories.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Grievance Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="Short description of the issue (e.g. Broken road pothole near bus terminal)"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Grievance Category *</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Detailed Description *</label>
                    <textarea
                      required
                      rows={4}
                      maxLength={500}
                      placeholder="Describe the issue. Mention specific hazards, safety risks, duration, etc."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    />
                    <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                      <span>Neural engine processes description inputs</span>
                      <span className="font-bold">{description.length}/500 characters</span>
                    </div>
                  </div>

                  {suggestedTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 p-3.5 bg-sky-50/50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40 rounded-xl text-xs">
                      <span className="font-bold text-sky-600 dark:text-sky-400 flex items-center space-x-0.5">
                        <Sparkles className="w-3.5 h-3.5 mr-0.5 text-sky-500 animate-pulse" />
                        <span>AI Suggested Categories:</span>
                      </span>
                      {suggestedTags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setCategory(tag)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all ${
                            category === tag 
                              ? 'bg-sky-500 text-white shadow-sm'
                              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-450 text-slate-400'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setFormStep(1)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition-all flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    onClick={() => {
                      if (!title.trim() || !description.trim()) {
                        showToast('Please fill out all required fields.', 'warning');
                        return;
                      }
                      setFormStep(3);
                    }}
                    className="px-6 py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1"
                  >
                    <span>Proceed to Location</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: LOCATION MAPPING */}
            {formStep === 3 && (
              <div className="space-y-4 animate-slide-in flex-1">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-1">Pin GPS Incident Location</h4>
                  <p className="text-xs text-slate-400">Lock geographical markers on the Leaflet coordinates grid.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-4">
                    <div className="h-80 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm relative">
                      <MapContainer 
                        center={[latitude, longitude]} 
                        zoom={13} 
                        style={{ width: '100%', height: '100%' }}
                      >
                        <TileLayer
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />
                        <MapPicker onPick={handleMapPick} />
                        <Marker position={[latitude, longitude]} />
                      </MapContainer>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Incident Ward Zone *</label>
                      <select
                        required
                        value={wardId}
                        onChange={(e) => setWardId(e.target.value)}
                        className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none"
                      >
                        <option value="" disabled>-- Select Ward --</option>
                        {wards.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Landmark / Place *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Near Metro Gate 2"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="block w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200/50 dark:border-slate-850 space-y-2 text-xs">
                      <span className="font-bold text-slate-400 uppercase tracking-wide text-[9px] block">Coordinates</span>
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-400">Lat:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{latitude}</span>
                      </div>
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-400">Lng:</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{longitude}</span>
                      </div>
                      
                      <button
                        type="button"
                        onClick={handleGPSAutoDetect}
                        className="w-full mt-2 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-[10px] font-bold rounded-lg transition-colors flex items-center justify-center space-x-1"
                      >
                        <MapPin className="w-3.5 h-3.5 text-sky-500" />
                        <span>Detect Current GPS</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setFormStep(2)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    onClick={() => {
                      if (!landmark.trim()) {
                        showToast('Please specify a landmark.', 'warning');
                        return;
                      }
                      setFormStep(4);
                    }}
                    className="px-6 py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1"
                  >
                    <span>Proceed to Media</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: UPLOAD IMAGES */}
            {formStep === 4 && (
              <div className="space-y-4 animate-slide-in flex-1">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-1">Attach Media Evidence</h4>
                  <p className="text-xs text-slate-400">Provide clear before-photos and optional video proof of the incident.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Photo upload zone */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">Image Proof (Max 5) *</label>
                    <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-sky-500/50 rounded-2xl p-6 transition-all text-center relative bg-slate-50/50 dark:bg-slate-950/20">
                      <input
                        type="file"
                        multiple
                        required={imageFiles.length === 0}
                        accept="image/*"
                        onChange={handleImageChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <span className="text-xs font-bold block text-slate-700 dark:text-slate-300">Drag & Drop Images Here</span>
                      <span className="text-[10px] text-slate-450 text-slate-400 block mt-1">or click to browse local files</span>
                    </div>

                    <button
                      type="button"
                      onClick={triggerCameraSnap}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-xl transition-colors flex items-center justify-center space-x-1.5"
                    >
                      <Camera className="w-4 h-4 text-sky-500" />
                      <span>Capture Live Camera Shot</span>
                    </button>

                    {/* Image Thumbnails preview */}
                    {imageFiles.length > 0 && (
                      <div className="grid grid-cols-5 gap-2 pt-2">
                        {imageFiles.map((file, idx) => (
                          <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                            <img
                              src={file.size === 18 ? 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=150' : URL.createObjectURL(file)}
                              alt={`preview-${idx}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(idx)}
                              className="absolute top-1 right-1 p-0.5 bg-red-650 hover:bg-red-500 text-white rounded-md shadow opacity-90 hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Video upload zone */}
                  <div className="space-y-3">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">Optional Video Clip</label>
                    <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-sky-500/50 rounded-2xl p-6 transition-all text-center relative bg-slate-50/50 dark:bg-slate-950/20">
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleVideoChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <Film className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <span className="text-xs font-bold block text-slate-700 dark:text-slate-300">Attach Incident Video</span>
                      <span className="text-[10px] text-slate-450 text-slate-400 block mt-1">or click to browse local files</span>
                    </div>

                    {videoFile && (
                      <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[80%]">{videoFile.name}</span>
                        <button
                          type="button"
                          onClick={removeVideo}
                          className="text-red-500 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setFormStep(3)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    onClick={() => {
                      if (imageFiles.length === 0) {
                        showToast('Please attach at least 1 image proof.', 'warning');
                        return;
                      }
                      setFormStep(5);
                    }}
                    className="px-6 py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1"
                  >
                    <span>Proceed to Preview</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: PREVIEW AND CONFIRM */}
            {formStep === 5 && (
              <div className="space-y-4 animate-slide-in flex-1">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-1">Verify Complaint details</h4>
                  <p className="text-xs text-slate-400">Review all options before analyzing and submitting to the neural dispatch engine.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-slate-50 dark:bg-slate-950/40 p-6 rounded-2xl border border-slate-150 dark:border-slate-850">
                  <div className="md:col-span-2 space-y-4">
                    <div className="text-xs">
                      <span className="font-bold text-slate-400 block mb-0.5">Title</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{title}</span>
                    </div>
                    <div className="text-xs">
                      <span className="font-bold text-slate-400 block mb-0.5">Detailed description</span>
                      <p className="text-slate-650 dark:text-slate-350 leading-relaxed text-justify bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-lg mt-1">{description}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="font-bold text-slate-400 block mb-0.5">Category</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{category}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block mb-0.5">Incident Ward</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {wards.find(w => w.id.toString() === wardId)?.name || `Ward ID ${wardId}`}
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block mb-0.5">Reference Landmark</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{landmark}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 block mb-0.5">Contact Notification Preference</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{contactMethod}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="text-xs">
                      <span className="font-bold text-slate-400 block mb-1">Attached Media Files</span>
                      <span className="text-[10px] text-slate-500 font-bold block">{imageFiles.length} Image(s), {videoFile ? 1 : 0} Video file</span>
                    </div>
                    
                    <div className="p-4 bg-white dark:bg-slate-900 border border-slate-155 dark:border-slate-800 rounded-xl space-y-3">
                      <label className="flex items-center space-x-2 text-xs font-semibold cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isEmergency}
                          onChange={(e) => setIsEmergency(e.target.checked)}
                          className="w-4 h-4 rounded text-red-650 bg-slate-100 border-slate-300 focus:ring-red-500"
                        />
                        <span className="text-red-500 flex items-center space-x-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Safety Emergency</span>
                        </span>
                      </label>

                      <label className="flex items-center space-x-2 text-xs font-semibold cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isAnonymous}
                          onChange={(e) => setIsAnonymous(e.target.checked)}
                          className="w-4 h-4 rounded text-sky-600 bg-slate-100 border-slate-300 focus:ring-sky-500"
                        />
                        <span className="text-slate-600 dark:text-slate-300 flex items-center space-x-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Submit Anonymously</span>
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => setFormStep(4)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  
                  <button
                    onClick={handleFormSubmit}
                    disabled={formLoading}
                    className="px-6 py-2.5 bg-govblue-600 hover:bg-govblue-500 disabled:bg-slate-800 text-white text-xs font-bold rounded-lg shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    {formLoading ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                        <span>AI Analyzing & Publishing...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Analyze & Submit Grievance</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 6: SUBMISSION SUCCESS & AI DISPATCH */}
            {formStep === 6 && submitSuccessData && (
              <div className="space-y-6 text-center py-6 animate-slide-in flex-1 flex flex-col items-center justify-center max-w-xl mx-auto">
                <div className="p-4 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-500 rounded-full animate-bounce">
                  <CheckCircle2 className="w-12 h-12" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white">Grievance Registered Successfully</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Neural validation analysis completed. Your reference ID is <span className="font-bold text-govblue-600 dark:text-sky-400">{submitSuccessData.id}</span>. An notification has been saved.
                  </p>
                </div>

                {/* AI telemetry metrics */}
                <div className="w-full bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-850 p-5 rounded-2xl text-xs grid grid-cols-3 gap-4">
                  <div>
                    <span className="font-bold text-slate-400 block mb-0.5">AI Severity</span>
                    <span className={`px-2.5 py-0.5 rounded font-extrabold uppercase text-[9px] inline-block ${
                      submitSuccessData.aiPrediction?.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-500' :
                      submitSuccessData.aiPrediction?.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-500' :
                      submitSuccessData.aiPrediction?.severity === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-500' :
                      'bg-blue-500/10 text-blue-500'
                    }`}>
                      {submitSuccessData.aiPrediction?.severity || 'MEDIUM'}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-400 block mb-0.5">Severity Score</span>
                    <span className="font-extrabold text-slate-800 dark:text-slate-200 text-sm inline-block pt-0.5">
                      {submitSuccessData.aiPrediction?.priorityScore || 50}/100
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-400 block mb-0.5">Duplicate Warning</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block pt-0.5">
                      {submitSuccessData.aiPrediction?.duplicateDetected ? 'Similar Match Nearby' : 'Unique Incident'}
                    </span>
                  </div>
                </div>

                <div className="flex space-x-3 w-full pt-4">
                  <button
                    onClick={() => navigate(`/citizen/track/${submitSuccessData.id}`)}
                    className="flex-1 py-2.5 bg-govblue-600 hover:bg-govblue-500 text-white text-xs font-bold rounded-xl shadow flex items-center justify-center space-x-1.5 transition-all"
                  >
                    <span>Track Live Timeline</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setSubmitSuccessData(null); setFormStep(1); }}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition-all"
                  >
                    File Another Grievance
                  </button>
                </div>
              </div>
            )}

          </div>
        ) : (
          
          /* HISTORY TAB */
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-150 dark:border-slate-850 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white font-display text-base">
                Your Registered Grievances
              </h3>
              <span className="text-xs text-slate-400 font-semibold">Showing {complaints.length} entries</span>
            </div>

            {complaints.length === 0 ? (
              <div className="text-center py-16 text-slate-450 text-slate-400">
                <FileText className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                <p className="text-sm font-semibold">No complaints registered yet.</p>
                <p className="text-xs mt-1">Switch to the "File New Grievance" tab to report a civic issue.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-850">
                {complaints.map((c) => (
                  <div 
                    key={c.id} 
                    className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-all gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-govblue-700 dark:text-sky-350">{c.id}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                          c.status === 'RESOLVED' ? 'bg-green-150 text-green-700' :
                          c.status === 'REJECTED' ? 'bg-red-150 text-red-700' :
                          c.status === 'ON_PROGRESS' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {c.status}
                        </span>
                        {c.isEmergency && (
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-red-500 text-white uppercase animate-pulse">
                            Emergency
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{c.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{c.description}</p>
                      
                      <div className="flex items-center space-x-3 text-[10px] text-slate-400 pt-1">
                        <span className="flex items-center"><MapPin className="w-3.5 h-3.5 mr-0.5 text-slate-400" />{c.landmark || 'No Landmark'}</span>
                        <span>Ward: {c.ward?.name || `Ward ${c.wardId}`}</span>
                        <span>Date: {new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 w-full md:w-auto">
                      <button
                        onClick={() => navigate(`/citizen/track/${c.id}`)}
                        className="flex-1 md:flex-none px-4.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-bold rounded-lg transition-all"
                      >
                        Track Progress
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        )}

      </main>
    </div>
  );
};
