import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyticsService } from '../../services/api';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { Shield, ArrowLeft, BarChart3, TrendingUp, HelpCircle, FileText, CheckCircle, RefreshCw } from 'lucide-react';
import { CardSkeleton } from '../../components/ui/Skeleton';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1'];

export const Analytics: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any | null>(null);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getSummary();
      setData(res);
    } catch (err) {
      console.error('Failed to load metrics data:', err);
    } finally {
      setLoading(false);
    }
  };

  const glassTooltipStyle = {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '12px',
    backdropFilter: 'blur(12px)',
    color: '#fff',
    fontSize: '11px',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)'
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col transition-colors duration-300">
        <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-900 shadow-sm h-16 flex items-center px-4">
          <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Loading Telemetry...</span>
          </div>
        </header>
        <main className="max-w-7xl w-full mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </main>
      </div>
    );
  }

  const { stats, charts } = data;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-300">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-900 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <button 
            onClick={() => navigate('/officer/dashboard')}
            className="flex items-center space-x-2 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-250 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Queue</span>
          </button>
          
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-govblue-600 dark:text-sky-400" />
            <h2 className="text-xs sm:text-sm font-bold font-display text-govblue-900 dark:text-white leading-none uppercase">
              Municipal Corp. Performance Analytics
            </h2>
          </div>
          <button
            onClick={fetchMetrics}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            title="Refresh analytics data"
          >
            <RefreshCw className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* BODY */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-slide-in">
        
        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Complaints Logged', value: stats.totalComplaints, icon: FileText, color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30' },
            { label: 'Active Unresolved Cases', value: stats.activeComplaints, icon: HelpCircle, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30' },
            { label: 'Confirmed Closed Today', value: stats.resolvedToday, icon: CheckCircle, color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30' },
            { label: 'Average Resolution Speed', value: `${stats.avgResolutionTime} hrs`, icon: TrendingUp, color: 'text-sky-500 bg-sky-50 dark:bg-sky-950/20 border-sky-100 dark:border-sky-900/30' }
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 p-6 rounded-2xl shadow-sm flex items-center justify-between transition-all hover:scale-[1.01]">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold leading-none">{card.label}</span>
                  <span className="text-2xl font-bold dark:text-white font-display mt-2 block">{card.value}</span>
                </div>
                <div className={`p-2.5 rounded-xl ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts block */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Daily Trend Line Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm flex flex-col h-[380px]">
            <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm mb-4">Grievance Submission Trend (Last 15 Days)</h3>
            <div className="flex-1 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.08} />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip contentStyle={glassTooltipStyle} />
                  <Line type="monotone" dataKey="complaints" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Distribution Pie Chart */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-6 shadow-sm flex flex-col h-[380px]">
            <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm mb-4">Grievance Category Distribution</h3>
            <div className="flex-1 w-full flex items-center justify-between gap-4 overflow-hidden">
              <div className="flex-1 h-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.categories}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {charts.categories.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={glassTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legends list */}
              <div className="flex-1 overflow-y-auto max-h-64 pr-2 space-y-2 text-[10px] text-slate-400">
                {charts.categories.map((entry: any, index: number) => (
                  <div key={entry.name} className="flex items-center justify-between border-b border-slate-50 dark:border-slate-850 pb-1.5">
                    <span className="flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                      <span className="font-medium line-clamp-1">{entry.name}</span>
                    </span>
                    <span className="font-bold text-slate-800 dark:text-white">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Ward-wise Complaints Breakdown */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl p-6 shadow-sm flex flex-col h-[380px] lg:col-span-2">
            <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm mb-4">Ward Location Redressal Performance</h3>
            <div className="flex-1 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.wards}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.08} />
                  <XAxis dataKey="wardName" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip contentStyle={glassTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="active" name="Active Issues" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved Issues" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Department Resolution Efficiency */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl p-6 shadow-sm flex flex-col h-[380px] lg:col-span-2">
            <h3 className="font-bold text-slate-900 dark:text-white font-display text-sm mb-4">Departmental Resolution Efficiency</h3>
            <div className="flex-1 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.departments} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.08} />
                  <XAxis type="number" stroke="#64748b" domain={[0, 100]} fontSize={10} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" width={90} fontSize={9} />
                  <Tooltip contentStyle={glassTooltipStyle} />
                  <Bar dataKey="efficiency" name="Resolution Efficiency (%)" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

      </main>
    </div>
  );
};
