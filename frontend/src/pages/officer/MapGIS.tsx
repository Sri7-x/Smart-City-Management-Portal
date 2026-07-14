import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsService } from '../../services/api';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { ArrowLeft, MapPin, Layers, Info, Filter, RefreshCw, Eye } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { showToast } from '../../components/ui/Toast';

// Fix default icon issues
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const createCustomMarker = (severity: string) => {
  const color = 
    severity === 'CRITICAL' ? '#ef4444' : 
    severity === 'HIGH' ? '#f97316' : 
    severity === 'MEDIUM' ? '#eab308' : 
    '#3b82f6';

  return new L.DivIcon({
    html: `<div style="background-color: ${color}; width: 16px; height: 16px; border: 3.5px solid white; border-radius: 50%; box-shadow: 0 0 12px ${color}"></div>`,
    className: 'custom-leaflet-marker',
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
};

const ZONES = [
  { id: 1, name: 'Zone A - Central Chennai', center: [13.04, 80.25], radius: 4500, color: '#3b82f6' },
  { id: 2, name: 'Zone B - South Tambaram', center: [12.92, 80.18], radius: 3500, color: '#10b981' }
];

export const MapGIS: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [allPoints, setAllPoints] = useState<any[]>([]);
  const [filteredPoints, setFilteredPoints] = useState<any[]>([]);
  const [showZones, setShowZones] = useState(true);

  // Filters State
  const [severityFilter, setSeverityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchPins();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [severityFilter, categoryFilter, statusFilter, allPoints]);

  const fetchPins = async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getHeatmap();
      setAllPoints(res.coordinates || []);
    } catch (err) {
      console.error('Failed to load heatmap coords:', err);
      // fallback mock
      const mockPoints = [
        { id: '1', title: 'Pothole on Gandhi Road', lat: 13.0063, lng: 80.2574, category: 'Road Damage', severity: 'CRITICAL', status: 'SUBMITTED' },
        { id: '2', title: 'Drainage overflow near bus stand', lat: 13.0827, lng: 80.2707, category: 'Drainage', severity: 'HIGH', status: 'ASSIGNED' },
        { id: '3', title: 'Street light broken', lat: 13.0405, lng: 80.2337, category: 'Street Light', severity: 'LOW', status: 'RESOLVED' }
      ];
      setAllPoints(mockPoints);
      showToast('Offline mode: Loaded fallback coordinates.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...allPoints];
    if (severityFilter) {
      result = result.filter(p => p.severity === severityFilter);
    }
    if (categoryFilter) {
      result = result.filter(p => p.category === categoryFilter);
    }
    if (statusFilter) {
      result = result.filter(p => p.status === statusFilter);
    }
    setFilteredPoints(result);
  };

  const categoriesList = Array.from(new Set(allPoints.map(p => p.category)));

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center transition-colors">
        <div className="flex flex-col items-center space-y-2">
          <div className="w-10 h-10 border-4 border-govblue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-bold text-slate-500">Retrieving GIS data overlay...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-950 flex flex-col overflow-hidden relative transition-colors duration-300">
      
      {/* GIS MAP CONTROLS OVERLAY (TOP BAR) */}
      <div className="absolute top-4 left-4 z-[1000] max-w-sm w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 animate-slide-in">
        
        {/* Navigation & Header */}
        <div className="flex items-center justify-between">
          <button 
            onClick={() => navigate('/officer/dashboard')}
            className="flex items-center space-x-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-250 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go Back</span>
          </button>
          <span className="text-[9px] font-bold text-sky-500 bg-sky-500/10 px-2 py-0.5 rounded uppercase tracking-wider">Live GIS grid</span>
        </div>

        <div className="space-y-1">
          <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm">Grievance Heat Map</h3>
          <p className="text-[10px] text-slate-400 leading-relaxed text-justify">
            Real-time coordinates telemetry. Adjust categories below to isolate priority zones.
          </p>
        </div>

        {/* Dynamic Filters Area */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs">
          <div className="flex items-center space-x-1.5 text-slate-400 font-bold uppercase text-[9px] mb-1">
            <Filter className="w-3.5 h-3.5" />
            <span>Interactive Filters</span>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg text-[10px] text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="">All Severities</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg text-[10px] text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="SUBMITTED">SUBMITTED</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="ON_PROGRESS">ON_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg text-[10px] text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categoriesList.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Toggle Zone layers */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center space-x-2 text-xs font-semibold cursor-pointer select-none text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showZones}
              onChange={(e) => setShowZones(e.target.checked)}
              className="w-4 h-4 rounded text-sky-600 bg-slate-100 border-slate-300 focus:ring-sky-500"
            />
            <span className="flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>Boundary Circles</span>
            </span>
          </label>
          <span className="text-[10px] text-slate-450 text-slate-450 font-bold bg-slate-100 dark:bg-slate-950 px-2 py-0.5 rounded border border-slate-200/50 dark:border-slate-800">{filteredPoints.length} Pins mapped</span>
        </div>
      </div>

      {/* MAP VIEW LAYER */}
      <div className="flex-1 w-full h-full">
        <MapContainer 
          center={[13.04, 80.25]} 
          zoom={12} 
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* Zones */}
          {showZones && ZONES.map((zone) => (
            <Circle
              key={zone.id}
              center={[zone.center[0], zone.center[1]]}
              radius={zone.radius}
              pathOptions={{ fillColor: zone.color, fillOpacity: 0.08, color: zone.color, weight: 1.5 }}
            />
          ))}

          {/* Grievance Pins */}
          {filteredPoints.map((p) => (
            <Marker
              key={p.id}
              position={[p.lat, p.lng]}
              icon={createCustomMarker(p.severity)}
            >
              <Popup>
                <div className="p-2.5 max-w-[220px] text-xs text-slate-900">
                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                    <span className="font-bold text-govblue-600 uppercase tracking-wide text-[9px]">{p.category}</span>
                    <span className="text-slate-400 font-bold text-[9px] tracking-wider">{p.id}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs mb-1 line-clamp-2">{p.title}</h4>
                  
                  <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-100">
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                      p.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                      p.severity === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                      p.severity === 'MEDIUM' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>{p.severity}</span>
                    <button
                      onClick={() => navigate(`/citizen/track/${p.id}`)}
                      className="text-[9px] text-sky-500 font-bold hover:underline"
                    >
                      Inspect Timeline
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

    </div>
  );
};
