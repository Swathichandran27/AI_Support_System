import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserGroupIcon,
  UserIcon,
  EnvelopeIcon,
  BriefcaseIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  UserPlusIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { userService } from '../../services/userService';

// Status Badge Component
const StatusBadge = ({ status }) => {
  const statusConfig = {
    online: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Online', dot: 'bg-emerald-400' },
    away: { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'Away', dot: 'bg-yellow-400' },
    busy: { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Busy', dot: 'bg-red-400' },
    offline: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', label: 'Offline', dot: 'bg-gray-400' },
  };

  const config = statusConfig[status] || statusConfig.offline;
  return (
    <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
};

// Role Badge Component
const RoleBadge = ({ role }) => {
  const roleConfig = {
    'Support Engineer': { color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', label: 'Support Engineer' },
    'Employee': { color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20', label: 'Employee' },
    'Manager': { color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', label: 'Manager' },
    'Admin': { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Admin' },
  };

  const config = roleConfig[role] || roleConfig.Employee;
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};

// Stat Card Component
const StatCard = ({ title, count, icon: Icon, color, subtitle }) => {
  const colorMap = {
    cyan: 'bg-cyan-500/10 text-cyan-400',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    yellow: 'bg-yellow-500/10 text-yellow-400',
    indigo: 'bg-indigo-500/10 text-indigo-400',
    red: 'bg-red-500/10 text-red-400',
    purple: 'bg-purple-500/10 text-purple-400',
  };

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 group">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-white/50 font-medium">{title}</p>
          <p className="text-3xl font-bold text-white mt-1">{count}</p>
          {subtitle && (
            <p className="text-xs text-white/30 mt-1">{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colorMap[color]} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// Team Member Card Component
const TeamMemberCard = ({ member }) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div 
      className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 hover:bg-white/10 transition-all duration-300 hover:translate-y-[-2px] cursor-pointer"
      onMouseEnter={() => setShowDetails(true)}
      onMouseLeave={() => setShowDetails(false)}
    >
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="relative">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center">
            <span className="text-white font-semibold text-lg">
              {member.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          </div>
          <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-[#111827] ${
            member.status === 'online' ? 'bg-emerald-400' :
            member.status === 'away' ? 'bg-yellow-400' :
            member.status === 'busy' ? 'bg-red-400' : 'bg-gray-400'
          }`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white truncate">{member.name}</h3>
              <p className="text-xs text-white/40 truncate">{member.email}</p>
            </div>
            <RoleBadge role={member.role} />
          </div>
          
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <StatusBadge status={member.status} />
            <span className="text-xs text-white/30">
              {member.department || 'Engineering'}
            </span>
            {member.ticketsAssigned > 0 && (
              <span className="text-xs text-cyan-400">
                {member.ticketsAssigned} tickets
              </span>
            )}
          </div>

          {/* Expanded Details */}
          {showDetails && (
            <div className="mt-3 pt-3 border-t border-white/10 animate-fade-in">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-white/30">Joined</span>
                  <p className="text-white/70">{member.joinedDate || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-white/30">Location</span>
                  <p className="text-white/70">{member.location || 'Remote'}</p>
                </div>
                <div>
                  <span className="text-white/30">Tickets Resolved</span>
                  <p className="text-white/70">{member.ticketsResolved || 0}</p>
                </div>
                <div>
                  <span className="text-white/30">Avg Response</span>
                  <p className="text-white/70">{member.avgResponseTime || 'N/A'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Department Section Component
const DepartmentSection = ({ title, members, icon: Icon }) => {
  if (members.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-5 h-5 text-cyan-400" />
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <span className="text-xs text-white/30">({members.length})</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {members.map((member) => (
          <TeamMemberCard key={member.id} member={member} />
        ))}
      </div>
    </div>
  );
};

const TeamOverview = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const [stats, setStats] = useState({
    totalMembers: 0,
    online: 0,
    away: 0,
    busy: 0,
    offline: 0,
    supportEngineers: 0,
    employees: 0,
  });

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    try {
      setLoading(true);
      const members = await userService.getTeamMembers();
      setTeamMembers(members);
      
      // Calculate stats
      const newStats = {
        totalMembers: members.length,
        online: members.filter(m => m.status === 'online').length,
        away: members.filter(m => m.status === 'away').length,
        busy: members.filter(m => m.status === 'busy').length,
        offline: members.filter(m => m.status === 'offline' || !m.status).length,
        supportEngineers: members.filter(m => m.role === 'Support Engineer').length,
        employees: members.filter(m => m.role === 'Employee').length,
      };
      setStats(newStats);
    } catch (err) {
      showNotification(err.message || 'Failed to fetch team data', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Filter team members
  const getFilteredMembers = () => {
    let filtered = [...teamMembers];

    // Apply search
    if (searchTerm) {
      filtered = filtered.filter(member =>
        member.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.department?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply role filter
    if (filterRole !== 'all') {
      filtered = filtered.filter(member => member.role === filterRole);
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(member => member.status === filterStatus);
    }

    return filtered;
  };

  const displayedMembers = getFilteredMembers();

  // Group members by department
  const getDepartmentGroups = () => {
    const groups = {};
    displayedMembers.forEach(member => {
      const dept = member.department || 'Other';
      if (!groups[dept]) {
        groups[dept] = [];
      }
      groups[dept].push(member);
    });
    return groups;
  };

  const departmentGroups = getDepartmentGroups();

  // Role options for filter
  const roleOptions = ['all', 'Employee', 'Support Engineer', 'Manager', 'Admin'];
  const statusOptions = ['all', 'online', 'away', 'busy', 'offline'];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">Loading team members...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <UserGroupIcon className="w-8 h-8 text-cyan-400" />
            Team Overview
          </h1>
          <p className="text-white/50 mt-1">
            View your team members and their current availability
          </p>
        </div>
        <button
          onClick={() => navigate('/team/calendar')}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          <ClockIcon className="w-5 h-5" />
          <span>View Calendar</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <StatCard
          title="Total Members"
          count={stats.totalMembers}
          icon={UserGroupIcon}
          color="cyan"
        />
        <StatCard
          title="Online"
          count={stats.online}
          icon={CheckCircleIcon}
          color="emerald"
          subtitle="Available"
        />
        <StatCard
          title="Away"
          count={stats.away}
          icon={ClockIcon}
          color="yellow"
        />
        <StatCard
          title="Busy"
          count={stats.busy}
          icon={XCircleIcon}
          color="red"
        />
        <StatCard
          title="Support Engineers"
          count={stats.supportEngineers}
          icon={UserIcon}
          color="indigo"
        />
        <StatCard
          title="Employees"
          count={stats.employees}
          icon={UserGroupIcon}
          color="purple"
        />
      </div>

      {/* Search and Filters */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              placeholder="Search by name, email, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FunnelIcon className="w-5 h-5" />
            <span>Filters</span>
            <ChevronDownIcon className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Filter Options */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-white/10">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1.5">Role</label>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              >
                {roleOptions.map(role => (
                  <option key={role} value={role} className="bg-[#111827] capitalize">
                    {role === 'all' ? 'All Roles' : role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1.5">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              >
                {statusOptions.map(status => (
                  <option key={status} value={status} className="bg-[#111827] capitalize">
                    {status === 'all' ? 'All Status' : status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-white/40">
          Showing {displayedMembers.length} member{displayedMembers.length !== 1 ? 's' : ''}
        </p>
        {(filterRole !== 'all' || filterStatus !== 'all' || searchTerm) && (
          <button
            onClick={() => {
              setSearchTerm('');
              setFilterRole('all');
              setFilterStatus('all');
            }}
            className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Team Members by Department */}
      {displayedMembers.length === 0 ? (
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
          <UserGroupIcon className="w-16 h-16 text-white/20 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No team members found</h3>
          <p className="text-white/40 text-sm">
            {searchTerm || filterRole !== 'all' || filterStatus !== 'all'
              ? 'Try adjusting your filters or search terms'
              : 'No team members available'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(departmentGroups).map(([department, members]) => (
            <DepartmentSection
              key={department}
              title={department}
              members={members}
              icon={department === 'Engineering' ? BriefcaseIcon : UserGroupIcon}
            />
          ))}
        </div>
      )}

      {/* Footer Stats */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-xs text-white/30">
        <div className="flex items-center gap-6">
          <span>Total: {teamMembers.length} members</span>
          <span>•</span>
          <span>Online: {stats.online}</span>
          <span>•</span>
          <span>Away: {stats.away}</span>
          <span>•</span>
          <span>Busy: {stats.busy}</span>
        </div>
        <div>
          Last updated: {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  );
};

export default TeamOverview;