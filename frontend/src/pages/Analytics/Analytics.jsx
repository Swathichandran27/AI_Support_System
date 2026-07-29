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
      // Get all tickets for analytics
      const tickets = await ticketService.getAll();
      
      // Process data
      const processedData = processAnalyticsData(tickets);
      setAnalyticsData(processedData);
    } catch (err) {
      showNotification(err.message || 'Failed to fetch analytics data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (tickets) => {
    // Status distribution
    const statusCounts = {};
    tickets.forEach(t => {
      statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
    });
    const statusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
    }));

    // Priority distribution
    const priorityCounts = {};
    tickets.forEach(t => {
      priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
    });
    const priorityDistribution = Object.entries(priorityCounts).map(([priority, count]) => ({
      priority,
      count,
    }));

    // Calculate overview stats
    const totalTickets = tickets.length;
    const resolvedTickets = tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;
    const openTickets = tickets.filter(t => t.status === 'Open').length;
    const inProgressTickets = tickets.filter(t => t.status === 'In Progress').length;

    // Mock activities (in real app, this would come from an activity log)
    const recentActivities = [
      {
        type: 'assigned',
        description: 'Ticket TKT-1001 assigned to you',
        user: 'System',
        time: '2 mins ago',
      },
      {
        type: 'resolved',
        description: 'Ticket TKT-1003 resolved by you',
        user: user?.name || 'You',
        time: '15 mins ago',
      },
      {
        type: 'commented',
        description: 'New comment on TKT-1002',
        user: 'John Doe',
        time: '1 hour ago',
      },
      {
        type: 'assigned',
        description: 'Ticket TKT-1004 assigned to Jane Smith',
        user: 'System',
        time: '2 hours ago',
      },
    ];

    return {
      overview: {
        totalTickets,
        resolvedTickets,
        avgResponseTime: '2.5h',
        satisfactionRate: '94%',
        openTickets,
        inProgressTickets,
      },
      trends: {
        ticketsTrend: 12,
        resolutionTrend: 8,
        responseTrend: -3,
        satisfactionTrend: 5,
      },
      statusDistribution,
      priorityDistribution,
      recentActivities,
      performanceMetrics: {
        avgResolutionTime: '3.2h',
        ticketsPerDay: 12,
        reopenedTickets: 3,
        escalationRate: '8%',
      },
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading analytics data...</p>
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
            Analytics Dashboard
          </h1>
          <p className="text-white/50 mt-1">
            Track performance metrics and insights for your support team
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
          <button
            onClick={() => navigate('/tickets/queue')}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-cyan-500/40"
          >
            <TicketIcon className="w-5 h-5" />
            <span>View Queue</span>
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <StatCard
          title="Total Tickets"
          value={overview.totalTickets}
          icon={TicketIcon}
          color="cyan"
          trend={trends.ticketsTrend}
        />
        <StatCard
          title="Resolved"
          value={overview.resolvedTickets}
          icon={CheckCircleIcon}
          color="emerald"
          trend={trends.resolutionTrend}
        />
        <StatCard
          title="Open"
          value={overview.openTickets}
          icon={ExclamationTriangleIcon}
          color="yellow"
        />
        <StatCard
          title="In Progress"
          value={overview.inProgressTickets}
          icon={ClockIcon}
          color="indigo"
        />
        <StatCard
          title="Avg Response"
          value={overview.avgResponseTime}
          icon={ClockIcon}
          color="purple"
          trend={trends.responseTrend}
        />
        <StatCard
          title="Satisfaction"
          value={overview.satisfactionRate}
          icon={StarIcon}
          color="pink"
          trend={trends.satisfactionTrend}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Status Distribution Chart */}
        <ChartCard title="Ticket Status Distribution" icon={ChartBarIcon}>
          <StatusBar data={statusDistribution} />
        </ChartCard>

        {/* Priority Distribution Chart */}
        <ChartCard title="Priority Distribution" icon={ExclamationTriangleIcon}>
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
              <h3 className="text-lg font-semibold text-white">Performance Metrics</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <PerformanceMetric
                label="Avg Resolution Time"
                value={performanceMetrics.avgResolutionTime}
                icon={ClockIcon}
                color="emerald"
                trend={-5}
              />
              <PerformanceMetric
                label="Tickets Per Day"
                value={performanceMetrics.ticketsPerDay}
                icon={ArrowTrendingUpIcon}
                color="cyan"
                trend={12}
              />
              <PerformanceMetric
                label="Reopened Tickets"
                value={performanceMetrics.reopenedTickets}
                icon={ArrowPathIcon}
                color="yellow"
                trend={-2}
              />
              <PerformanceMetric
                label="Escalation Rate"
                value={performanceMetrics.escalationRate}
                icon={ExclamationTriangleIcon}
                color="red"
                trend={-1}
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