import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  UserGroupIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  TicketIcon,
  CalendarIcon,
  ArrowPathIcon,
  DocumentChartBarIcon,
  UserIcon,
  ChatBubbleLeftRightIcon,
  StarIcon,
  UserPlusIcon,  // Add this import
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { ticketService } from '../../services/ticketService';
import { getDisplayTicketId } from '../../utils/ticketUtils';


// Stat Card Component
const StatCard = ({ title, value, icon: Icon, color, trend, trendValue, subtitle }) => {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
    indigo: 'bg-indigo-500/10 text-indigo-400',
    red: 'bg-red-500/10 text-red-400',
    purple: 'bg-purple-500/10 text-purple-400',
    pink: 'bg-pink-500/10 text-pink-400',
  };

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-white/50 font-medium">{title}</p>
          <p className="text-3xl font-bold text-white mt-2">{value}</p>
          {subtitle && (
            <p className="text-xs text-white/30 mt-1">{subtitle}</p>
          )}
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-xs ${trend > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {trend > 0 ? (
                <ArrowTrendingUpIcon className="w-3 h-3" />
              ) : (
                <ArrowTrendingDownIcon className="w-3 h-3" />
              )}
              <span>{Math.abs(trend)}% from last week</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colorMap[color]} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// Chart Component (Simulated)
const ChartCard = ({ title, children, icon: Icon }) => {
  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-5 h-5 text-cyan-400" />
        <h3 className="text-lg font-semibold text-white">{title}</h3>
      </div>
      {children}
    </div>
  );
};

// Status Distribution Bar
const StatusBar = ({ data }) => {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const colors = {
    'Open': 'bg-cyan-500',
    'Assigned': 'bg-indigo-500',
    'In Progress': 'bg-yellow-500',
    'Resolved': 'bg-emerald-500',
    'Closed': 'bg-gray-500',
  };

  return (
    <div className="space-y-3">
      <div className="flex h-4 rounded-full overflow-hidden">
        {data.map((item, index) => (
          <div
            key={index}
            className={`${colors[item.status] || 'bg-gray-500'} transition-all duration-500`}
            style={{ width: `${(item.count / total) * 100}%` }}
            title={`${item.status}: ${item.count}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {data.map((item, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${colors[item.status] || 'bg-gray-500'}`} />
            <span className="text-xs text-white/60">{item.status}</span>
            <span className="text-xs text-white/30">({item.count})</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Priority Distribution
const PriorityChart = ({ data }) => {
  const colors = {
    'Critical': 'bg-red-500',
    'High': 'bg-orange-500',
    'Medium': 'bg-yellow-500',
    'Low': 'bg-emerald-500',
  };

  const maxCount = Math.max(...data.map(d => d.count));

  return (
    <div className="space-y-3">
      {data.map((item, index) => (
        <div key={index} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/60">{item.priority}</span>
            <span className="text-white/30">{item.count}</span>
          </div>
          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full ${colors[item.priority] || 'bg-gray-500'} rounded-full transition-all duration-500`}
              style={{ width: maxCount > 0 ? `${(item.count / maxCount) * 100}%` : '0%' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

// Recent Activity List
const ActivityList = ({ activities }) => {
  const getActivityIcon = (type) => {
    switch(type) {
      case 'assigned': return <UserPlusIcon className="w-4 h-4 text-indigo-400" />;
      case 'resolved': return <CheckCircleIcon className="w-4 h-4 text-emerald-400" />;
      case 'commented': return <ChatBubbleLeftRightIcon className="w-4 h-4 text-yellow-400" />;
      default: return <TicketIcon className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
      {activities.map((activity, index) => (
        <div key={index} className="flex items-start gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors">
          <div className="p-1.5 rounded-lg bg-white/5">
            {getActivityIcon(activity.type)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white/70 truncate">{activity.description}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-white/30">{activity.user}</span>
              <span className="text-xs text-white/20">•</span>
              <span className="text-xs text-white/20">{activity.time}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Performance Metric Component
const PerformanceMetric = ({ label, value, icon: Icon, color, trend }) => {
  const colorMap = {
    emerald: 'text-emerald-400',
    cyan: 'text-cyan-400',
    yellow: 'text-yellow-400',
    indigo: 'text-indigo-400',
    red: 'text-red-400',
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all duration-300">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg bg-${color}-500/10`}>
          <Icon className={`w-5 h-5 ${colorMap[color]}`} />
        </div>
        <div className="flex-1">
          <p className="text-xs text-white/40">{label}</p>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-white">{value}</span>
            {trend && (
              <span className={`text-xs ${trend > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {trend > 0 ? '+' : ''}{trend}%
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const Analytics = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState({
    overview: {
      totalTickets: 0,
      resolvedTickets: 0,
      avgResponseTime: '0h',
      satisfactionRate: '0%',
      openTickets: 0,
      inProgressTickets: 0,
    },
    trends: {
      ticketsTrend: 0,
      resolutionTrend: 0,
      responseTrend: 0,
      satisfactionTrend: 0,
    },
    statusDistribution: [],
    priorityDistribution: [],
    recentActivities: [],
    performanceMetrics: {
      avgResolutionTime: '0h',
      ticketsPerDay: 0,
      reopenedTickets: 0,
      escalationRate: '0%',
    },
  });

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      // Get all tickets
      const allTickets = await ticketService.getAll();
      
      // Filter to tickets assigned ONLY to logged-in engineer
      const myTickets = allTickets.filter(t => 
        t.assignedTo?.id === user?.id || String(t.assignedTo?.id) === String(user?.id)
      );

      // Process data
      const processedData = processAnalyticsData(myTickets);
      setAnalyticsData(processedData);
    } catch (err) {
      showNotification(err.message || 'Failed to fetch analytics data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (myTickets) => {
    // Status distribution (real engineer tickets)
    const statusCounts = { 'OPEN': 0, 'ASSIGNED': 0, 'IN_PROGRESS': 0, 'RESOLVED': 0, 'CLOSED': 0 };
    myTickets.forEach(t => {
      const s = String(t.status || 'OPEN').toUpperCase().replace(/[\s_]+/g, '');
      const key = s === 'INPROGRESS' ? 'IN_PROGRESS' : s;
      statusCounts[key] = (statusCounts[key] || 0) + 1;
    });
    const statusDistribution = [
      { status: 'Open', count: statusCounts['OPEN'] || 0 },
      { status: 'Assigned', count: statusCounts['ASSIGNED'] || 0 },
      { status: 'In Progress', count: statusCounts['IN_PROGRESS'] || 0 },
      { status: 'Resolved', count: statusCounts['RESOLVED'] || 0 },
      { status: 'Closed', count: statusCounts['CLOSED'] || 0 },
    ].filter(item => item.count > 0 || myTickets.length === 0);

    // Priority distribution (real engineer tickets)
    const priorityCounts = { 'CRITICAL': 0, 'HIGH': 0, 'MEDIUM': 0, 'LOW': 0 };
    myTickets.forEach(t => {
      const p = String(t.priority || 'MEDIUM').toUpperCase();
      priorityCounts[p] = (priorityCounts[p] || 0) + 1;
    });
    const priorityDistribution = [
      { priority: 'Critical', count: priorityCounts['CRITICAL'] || 0 },
      { priority: 'High', count: priorityCounts['HIGH'] || 0 },
      { priority: 'Medium', count: priorityCounts['MEDIUM'] || 0 },
      { priority: 'Low', count: priorityCounts['LOW'] || 0 },
    ];

    // Calculate overview stats
    const totalTickets = myTickets.length;
    const resolvedList = myTickets.filter(t => String(t.status).toUpperCase() === 'RESOLVED' || String(t.status).toUpperCase() === 'CLOSED');
    const resolvedTickets = resolvedList.length;
    const openTickets = myTickets.filter(t => String(t.status).toUpperCase() === 'OPEN' || String(t.status).toUpperCase() === 'ASSIGNED').length;
    const inProgressTickets = myTickets.filter(t => String(t.status).toUpperCase() === 'IN_PROGRESS' || String(t.status).toUpperCase() === 'INPROGRESS').length;

    // Real SLA Compliance Rate
    const slaMetCount = resolvedList.filter(t => !t.slaDueAt || (t.updatedAt && new Date(t.updatedAt) <= new Date(t.slaDueAt))).length;
    const satisfactionRate = resolvedTickets > 0 ? `${Math.round((slaMetCount / resolvedTickets) * 100)}%` : '100%';

    // Real Avg Resolution Time (hours)
    let totalResTimeHours = 0;
    resolvedList.forEach(t => {
      if (t.createdAt && t.updatedAt) {
        const diffMs = new Date(t.updatedAt) - new Date(t.createdAt);
        totalResTimeHours += Math.max(0.1, diffMs / (1000 * 60 * 60));
      } else {
        totalResTimeHours += 1.5;
      }
    });
    const avgResTimeStr = resolvedTickets > 0 ? `${(totalResTimeHours / resolvedTickets).toFixed(1)}h` : '0.0h';

    // Real Recent Activities from engineer's tickets
    const extractedActivities = [];
    myTickets.forEach(t => {
      if (t.history && t.history.length > 0) {
        t.history.forEach(h => {
          extractedActivities.push({
            type: h.event.includes('RESOLVED') ? 'resolved' : h.event.includes('Assigned') ? 'assigned' : 'ticket',
            description: `Ticket ${getDisplayTicketId(t)}: ${h.event}`,
            user: h.user || user?.name || 'Engineer',
            time: h.date ? new Date(h.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
            timestamp: h.date ? new Date(h.date).getTime() : 0,
          });
        });
      } else {
        extractedActivities.push({
          type: 'assigned',
          description: `Ticket ${getDisplayTicketId(t)} (${t.title}) assigned to ${user?.name || 'you'}`,
          user: 'Routing Agent',
          time: t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'Recently',
          timestamp: t.createdAt ? new Date(t.createdAt).getTime() : 0,
        });
      }
    });

    extractedActivities.sort((a, b) => b.timestamp - a.timestamp);
    const recentActivities = extractedActivities.slice(0, 6);

    const todayStr = new Date().toISOString().split('T')[0];
    const resolvedTodayCount = resolvedList.filter(t => t.updatedAt && new Date(t.updatedAt).toISOString().split('T')[0] === todayStr).length;

    return {
      overview: {
        totalTickets,
        resolvedTickets,
        avgResponseTime: avgResTimeStr,
        satisfactionRate,
        openTickets,
        inProgressTickets,
      },
      trends: {
        ticketsTrend: null,
        resolutionTrend: null,
        responseTrend: null,
        satisfactionTrend: null,
      },
      statusDistribution,
      priorityDistribution,
      recentActivities: recentActivities.length > 0 ? recentActivities : [
        {
          type: 'assigned',
          description: 'No ticket activity recorded yet for your account.',
          user: user?.name || 'You',
          time: 'Now',
        }
      ],
      performanceMetrics: {
        avgResolutionTime: avgResTimeStr,
        ticketsPerDay: resolvedTodayCount,
        reopenedTickets: 0,
        escalationRate: satisfactionRate,
      },
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading engineer analytics...</p>
        </div>
      </div>
    );
  }

  const { overview, trends, statusDistribution, priorityDistribution, recentActivities, performanceMetrics } = analyticsData;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <DocumentChartBarIcon className="w-8 h-8 text-cyan-400" />
            Engineer Console Analytics: {user?.name || 'Swathi'} 🛠️
          </h1>
          <p className="text-white/50 mt-1 text-sm">
            Real-time performance metrics and SLA compliance for {user?.name || 'your assigned account'}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAnalytics}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowPathIcon className="w-5 h-5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <StatCard
          title="Assigned Tickets"
          value={overview.totalTickets}
          icon={TicketIcon}
          color="cyan"
          subtitle="Total assigned"
        />
        <StatCard
          title="Resolved"
          value={overview.resolvedTickets}
          icon={CheckCircleIcon}
          color="emerald"
          subtitle="Completed"
        />
        <StatCard
          title="Open Queue"
          value={overview.openTickets}
          icon={ExclamationTriangleIcon}
          color="yellow"
          subtitle="Assigned / Open"
        />
        <StatCard
          title="In Progress"
          value={overview.inProgressTickets}
          icon={ClockIcon}
          color="indigo"
          subtitle="Active work"
        />
        <StatCard
          title="Avg Resolution"
          value={overview.avgResponseTime}
          icon={ClockIcon}
          color="purple"
          subtitle="Real duration"
        />
        <StatCard
          title="SLA Compliance"
          value={overview.satisfactionRate}
          icon={StarIcon}
          color="pink"
          subtitle="On-time met rate"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Status Distribution Chart */}
        <ChartCard title="Your Ticket Status Distribution" icon={ChartBarIcon}>
          <StatusBar data={statusDistribution} />
        </ChartCard>

        {/* Priority Distribution Chart */}
        <ChartCard title="Your Priority Distribution" icon={ExclamationTriangleIcon}>
          <PriorityChart data={priorityDistribution} />
        </ChartCard>
      </div>

      {/* Performance Metrics & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Metrics */}
        <div className="lg:col-span-2">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <UserIcon className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-semibold text-white">Personal Performance Metrics</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <PerformanceMetric
                label="Avg Resolution Time"
                value={performanceMetrics.avgResolutionTime}
                icon={ClockIcon}
                color="emerald"
              />
              <PerformanceMetric
                label="Resolved Today"
                value={performanceMetrics.ticketsPerDay}
                icon={ArrowTrendingUpIcon}
                color="cyan"
              />
              <PerformanceMetric
                label="Active Workload"
                value={overview.inProgressTickets + overview.openTickets}
                icon={ArrowPathIcon}
                color="yellow"
              />
              <PerformanceMetric
                label="SLA Compliance Rate"
                value={performanceMetrics.escalationRate}
                icon={ExclamationTriangleIcon}
                color="emerald"
              />
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div>
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <ClockIcon className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-semibold text-white">Recent Activity</h3>
            </div>
            <ActivityList activities={recentActivities} />
          </div>
        </div>
      </div>

      {/* Footer Stats */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-white/30">
        <div className="flex items-center gap-6">
          <span>Data updated: {new Date().toLocaleString()}</span>
          <span>•</span>
          <span>Period: Last 30 days</span>
        </div>
        <div>
          Generated by AuraIT Analytics
        </div>
      </div>
    </div>
  );
};

export default Analytics;