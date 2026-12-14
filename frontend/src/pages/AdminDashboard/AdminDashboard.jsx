import React, { useEffect, useState } from 'react';

import {
  ShieldCheckIcon,
  HomeIcon,
  UserGroupIcon,
  UsersIcon,
  BuildingOfficeIcon,
  ClipboardDocumentListIcon,
  ArrowRightOnRectangleIcon,
  ArrowPathIcon,
  TicketIcon,
  PlusIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';

import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';

const EMPTY_ENGINEER = {
  name: '',
  email: '',
  password: '',
  departmentId: '',
};

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: HomeIcon },
  { id: 'engineers', label: 'IT Engineers', icon: UserGroupIcon },
  { id: 'users', label: 'All Users', icon: UsersIcon },
  { id: 'departments', label: 'Departments', icon: BuildingOfficeIcon },
  { id: 'policies', label: 'Remediation Policy', icon: ShieldCheckIcon },
  { id: 'audit', label: 'Audit Logs', icon: ClipboardDocumentListIcon },
];

const inputClass =
  'w-full px-4 py-3 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-cyan-500';

const primaryButton =
  'px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium disabled:opacity-50';

const secondaryButton =
  'px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-sm disabled:opacity-50';

const panelClass =
  'bg-slate-800/60 border border-white/10 rounded-2xl p-5';

const errorText = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  'The operation could not be completed.';

const formatDate = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
};

const Status = ({ enabled, yes = 'Active', no = 'Inactive' }) => (
  <span
    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
      enabled
        ? 'bg-emerald-500/15 text-emerald-400'
        : 'bg-slate-500/20 text-slate-400'
    }`}
  >
    {enabled ? yes : no}
  </span>
);

const Metric = ({ label, value, icon: Icon }) => (
  <div className={panelClass}>
    <Icon className="w-6 h-6 text-cyan-400 mb-4" />
    <p className="text-sm text-slate-400">{label}</p>
    <p className="text-3xl font-bold mt-2">{value ?? '—'}</p>
  </div>
);

const AdminDashboard = () => {
  const { user, logout } = useAuth();

  const [page, setPage] = useState('dashboard');
  const [dashboard, setDashboard] = useState({});
  const [engineers, setEngineers] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [engineerForm, setEngineerForm] =
    useState({ ...EMPTY_ENGINEER });

  const [editingId, setEditingId] = useState(null);
  const [departmentName, setDepartmentName] = useState('');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    const [
      dashboardData,
      engineerData,
      userData,
      departmentData,
      policyData,
      auditData,
    ] = await Promise.all([
      adminService.getDashboard(),
      adminService.getEngineers(),
      adminService.getUsers(),
      adminService.getDepartments(),
      adminService.getRemediationPolicy(),
      adminService.getAuditLogs(),
    ]);

    setDashboard(dashboardData);
    setEngineers(engineerData);
    setUsers(userData);
    setDepartments(departmentData);
    setPolicy(policyData);
    setAuditLogs(auditData);
  };

  const refresh = async () => {
    setLoading(true);
    setError('');

    try {
      await loadData();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const runOperation = async (operation, message) => {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      await operation();
      setSuccess(message);

      try {
        await loadData();
      } catch (refreshError) {
        setError(
          'Operation succeeded, but refreshing failed: ' +
          errorText(refreshError)
        );
      }

      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    setSearch('');
    setError('');
    setSuccess('');
  };

  const resetEngineerForm = () => {
    setEngineerForm({ ...EMPTY_ENGINEER });
    setEditingId(null);
  };

  const submitEngineer = async (event) => {
    event.preventDefault();

    const data = {
      name: engineerForm.name.trim(),
      departmentId: Number(engineerForm.departmentId),
    };

    if (!data.name || !data.departmentId) {
      setError('Name and department are required.');
      return;
    }

    if (!editingId) {
      data.email = engineerForm.email.trim();
      data.password = engineerForm.password;

      const passwordBytes =
        new TextEncoder().encode(data.password).length;

      if (data.password.length < 12 || passwordBytes > 72) {
        setError(
          'Password must contain at least 12 characters and at most 72 UTF-8 bytes.'
        );
        return;
      }
    }

    const completed = await runOperation(
      () =>
        editingId
          ? adminService.updateEngineer(editingId, data)
          : adminService.createEngineer(data),
      editingId
        ? 'Engineer details updated.'
        : 'Support engineer account created.'
    );

    if (completed) resetEngineerForm();
  };

  const editEngineer = (engineer) => {
    setEditingId(engineer.id);

    setEngineerForm({
      name: engineer.name,
      email: engineer.email,
      password: '',
      departmentId: engineer.departmentId || '',
    });
  };

  const toggleEngineer = async (engineer) => {
    const enabled = !engineer.active;

    if (
      !window.confirm(
        `${enabled ? 'Activate' : 'Deactivate'} ${engineer.name}?`
      )
    ) return;

    await runOperation(
      () => adminService.setEngineerActive(engineer.id, enabled),
      enabled ? 'Engineer activated.' : 'Engineer deactivated.'
    );
  };

  const togglePermission = async (engineer) => {
    const enabled = !engineer.remediationApprovalEnabled;

    if (
      !window.confirm(
        `${enabled ? 'Grant' : 'Revoke'} remediation approval permission for ${engineer.name}?`
      )
    ) return;

    await runOperation(
      () => adminService.setEngineerPermission(engineer.id, enabled),
      enabled ? 'Approval permission granted.' : 'Approval permission revoked.'
    );
  };

  const togglePolicy = async () => {
    if (!policy) return;

    const enabled = !policy.enabled;

    const message = enabled
      ? 'Enable engineer-approved endpoint remediation? Employee consent will still be required.'
      : 'Disable new remediation authorization? Already executing actions may continue.';

    if (!window.confirm(message)) return;

    await runOperation(
      () => adminService.setRemediationPolicy(enabled),
      enabled
        ? 'Endpoint remediation enabled.'
        : 'Endpoint remediation disabled.'
    );
  };

  const submitDepartment = async (event) => {
    event.preventDefault();

    const name = departmentName.trim();

    if (!name) return;

    const completed = await runOperation(
      () => adminService.createDepartment(name),
      'Department created successfully.'
    );

    if (completed) setDepartmentName('');
  };

  const matchesSearch = (account) =>
    [
      account.name,
      account.email,
      account.role,
      account.departmentName,
    ]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase());

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Metric
          label="Employees"
          value={dashboard.totalEmployees}
          icon={UsersIcon}
        />

        <Metric
          label="Support Engineers"
          value={dashboard.totalEngineers}
          icon={UserGroupIcon}
        />

        <Metric
          label="Total Tickets"
          value={dashboard.totalTickets}
          icon={TicketIcon}
        />

        <Metric
          label="Departments"
          value={dashboard.totalDepartments}
          icon={BuildingOfficeIcon}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className={panelClass}>
          <h2 className="text-lg font-semibold mb-5">
            Ticket Overview
          </h2>

          {[
            ['Open', dashboard.openTickets, 'bg-blue-500'],
            ['Assigned', dashboard.assignedTickets, 'bg-indigo-500'],
            ['In Progress', dashboard.inProgressTickets, 'bg-amber-500'],
            ['Resolved', dashboard.resolvedTickets, 'bg-emerald-500'],
            ['Closed', dashboard.closedTickets, 'bg-slate-500'],
          ].map(([label, value, color]) => (
            <div key={label} className="mb-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-300">{label}</span>
                <span>{value ?? '—'}</span>
              </div>

              <div className="h-2 rounded-full bg-slate-900">
                <div
                  className={`h-2 rounded-full ${color}`}
                  style={{
                    width: `${
                      dashboard.totalTickets
                        ? Math.min(
                            100,
                            ((value || 0) / dashboard.totalTickets) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className={panelClass}>
          <h2 className="text-lg font-semibold mb-5">
            System Administration
          </h2>

          <div className="space-y-4">
            {[
              ['Active engineers', dashboard.activeEngineers],
              ['Inactive engineers', dashboard.inactiveEngineers],
              ['Trusted engineers', dashboard.trustedEngineers],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between border-b border-white/10 pb-3"
              >
                <span className="text-slate-400">{label}</span>
                <span className="font-semibold">{value ?? '—'}</span>
              </div>
            ))}

            <div className="flex justify-between items-center">
              <span className="text-slate-400">
                Endpoint remediation
              </span>

              {policy && (
                <Status
                  enabled={policy.enabled}
                  yes="Enabled"
                  no="Disabled"
                />
              )}
            </div>

            <button
              className={primaryButton}
              onClick={() => changePage('policies')}
            >
              Manage policy
            </button>
          </div>
        </section>
      </div>
    </div>
  );

  const renderEngineers = () => (
    <div className="space-y-6">
      <section className={panelClass}>
        <h2 className="text-lg font-semibold mb-2">
          {editingId ? 'Edit Support Engineer' : 'Create Support Engineer'}
        </h2>

        <p className="text-sm text-slate-400 mb-5">
          New engineers receive standard support access.
          Remediation approval permission must be granted separately.
        </p>

        <form
          onSubmit={submitEngineer}
          className="grid md:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-sm mb-2">Full name</label>

            <input
              className={inputClass}
              required
              maxLength={100}
              value={engineerForm.name}
              onChange={(e) =>
                setEngineerForm({
                  ...engineerForm,
                  name: e.target.value,
                })
              }
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Email address</label>

            <input
              className={inputClass}
              type="email"
              required
              disabled={Boolean(editingId)}
              value={engineerForm.email}
              onChange={(e) =>
                setEngineerForm({
                  ...engineerForm,
                  email: e.target.value,
                })
              }
            />
          </div>

          {!editingId && (
            <div>
              <label className="block text-sm mb-2">Password</label>

              <input
                className={inputClass}
                type="password"
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Minimum 12 characters"
                value={engineerForm.password}
                onChange={(e) =>
                  setEngineerForm({
                    ...engineerForm,
                    password: e.target.value,
                  })
                }
              />
            </div>
          )}

          <div>
            <label className="block text-sm mb-2">Department</label>

            <select
              className={inputClass}
              required
              value={engineerForm.departmentId}
              onChange={(e) =>
                setEngineerForm({
                  ...engineerForm,
                  departmentId: e.target.value,
                })
              }
            >
              <option value="">Select department</option>

              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.departmentName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex gap-3">
            <button
              type="submit"
              disabled={busy}
              className={primaryButton}
            >
              {editingId ? 'Save Changes' : 'Create Engineer'}
            </button>

            {editingId && (
              <button
                type="button"
                className={secondaryButton}
                onClick={resetEngineerForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className={panelClass}>
        <div className="flex flex-wrap justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold">
            Support Engineers ({engineers.length})
          </h2>

          <input
            className={`${inputClass} md:max-w-xs`}
            placeholder="Search engineers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="text-slate-400 border-b border-white/10">
              <tr>
                {[
                  'Engineer',
                  'Department',
                  'Account',
                  'Approval Access',
                  'Actions',
                ].map((label) => (
                  <th key={label} className="p-3">{label}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {engineers.filter(matchesSearch).map((engineer) => (
                <tr
                  key={engineer.id}
                  className="border-b border-white/5"
                >
                  <td className="p-3">
                    <p className="font-medium">{engineer.name}</p>
                    <p className="text-xs text-slate-400">
                      {engineer.email}
                    </p>
                  </td>

                  <td className="p-3">
                    {engineer.departmentName || 'Unassigned'}
                  </td>

                  <td className="p-3">
                    <Status enabled={engineer.active} />
                  </td>

                  <td className="p-3">
                    <Status
                      enabled={engineer.remediationApprovalEnabled}
                      yes="Granted"
                      no="Not granted"
                    />
                  </td>

                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={busy}
                        className={secondaryButton}
                        onClick={() => editEngineer(engineer)}
                      >
                        <PencilSquareIcon className="w-4 h-4 inline mr-1" />
                        Edit
                      </button>

                      <button
                        disabled={busy}
                        className={secondaryButton}
                        onClick={() => toggleEngineer(engineer)}
                      >
                        {engineer.active ? 'Deactivate' : 'Activate'}
                      </button>

                      <button
                        disabled={busy || !engineer.active}
                        className={secondaryButton}
                        onClick={() => togglePermission(engineer)}
                      >
                        {engineer.remediationApprovalEnabled
                          ? 'Revoke Approval'
                          : 'Grant Approval'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!engineers.filter(matchesSearch).length && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    No engineers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );

  const renderUsers = () => (
    <section className={panelClass}>
      <div className="flex flex-wrap justify-between gap-4 mb-5">
        <h2 className="text-lg font-semibold">
          Registered Users ({users.length})
        </h2>

        <input
          className={`${inputClass} md:max-w-xs`}
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="text-slate-400 border-b border-white/10">
            <tr>
              {['Name', 'Email', 'Role', 'Department', 'Status'].map(
                (label) => (
                  <th key={label} className="p-3">{label}</th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {users.filter(matchesSearch).map((account) => (
              <tr key={account.id} className="border-b border-white/5">
                <td className="p-3">{account.name}</td>
                <td className="p-3">{account.email}</td>
                <td className="p-3">{account.role}</td>
                <td className="p-3">{account.departmentName || '—'}</td>
                <td className="p-3">
                  <Status enabled={account.active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!users.filter(matchesSearch).length && (
          <p className="p-6 text-center text-slate-400">
            No users found.
          </p>
        )}
      </div>
    </section>
  );

  const renderDepartments = () => (
    <div className="space-y-6">
      <section className={panelClass}>
        <h2 className="text-lg font-semibold mb-4">
          Create Department
        </h2>

        <form
          onSubmit={submitDepartment}
          className="flex flex-wrap gap-3"
        >
          <input
            className={`${inputClass} md:max-w-md`}
            required
            maxLength={100}
            placeholder="Department name"
            value={departmentName}
            onChange={(e) => setDepartmentName(e.target.value)}
          />

          <button disabled={busy} className={primaryButton}>
            <PlusIcon className="w-4 h-4 inline mr-1" />
            Add Department
          </button>
        </form>
      </section>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {departments.map((department) => (
          <div key={department.id} className={panelClass}>
            <BuildingOfficeIcon className="w-7 h-7 text-cyan-400 mb-3" />

            <h3 className="font-semibold">
              {department.departmentName}
            </h3>

            <p className="text-sm text-slate-400 mt-2">
              {engineers.filter(
                (engineer) => engineer.departmentId === department.id
              ).length} support engineers
            </p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPolicies = () => (
    <div className="space-y-6">
      <section className={panelClass}>
        <div className="flex items-start gap-4">
          <ShieldCheckIcon className="w-10 h-10 text-cyan-400 shrink-0" />

          <div className="flex-1">
            <h2 className="text-xl font-semibold">
              Global Endpoint Remediation Policy
            </h2>

            <p className="text-slate-400 text-sm mt-2">
              Controls whether approved system-changing actions
              can receive execution authorization.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              {policy && (
                <Status
                  enabled={policy.enabled}
                  yes="Enabled"
                  no="Disabled"
                />
              )}

              <button
                disabled={busy || !policy}
                className={
                  policy?.enabled
                    ? 'px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50'
                    : primaryButton
                }
                onClick={togglePolicy}
              >
                {policy?.enabled
                  ? 'Disable Remediation'
                  : 'Enable Remediation'}
              </button>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              Last updated: {formatDate(policy?.updatedAt)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-5">
        <section className={panelClass}>
          <h3 className="font-semibold text-emerald-400 mb-4">
            Read-only Diagnostics
          </h3>

          <div className="space-y-3 text-sm text-slate-300">
            <p>Check disk space</p>
            <p>Check network connectivity</p>
            <p>Check print spooler</p>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Available independently of the remediation switch.
            Employee consent remains mandatory.
          </p>
        </section>

        <section className={panelClass}>
          <h3 className="font-semibold text-amber-400 mb-4">
            Controlled Remediation
          </h3>

          <div className="space-y-3 text-sm text-slate-300">
            <p>Flush DNS cache</p>
            <p>Restart print spooler</p>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Requires global enablement, trusted assigned engineer
            approval, employee consent and administrator privileges
            on the endpoint.
          </p>
        </section>
      </div>

      <section className={panelClass}>
        <h3 className="font-semibold mb-3">
          Trusted Engineer Permissions
        </h3>

        <p className="text-sm text-slate-400 mb-4">
          Only active engineers with explicitly granted permission
          can approve remediation.
        </p>

        <button
          className={primaryButton}
          onClick={() => changePage('engineers')}
        >
          Manage Engineer Permissions
        </button>
      </section>
    </div>
  );

  const renderAudit = () => (
    <section className={panelClass}>
      <h2 className="text-lg font-semibold mb-2">
        Administrative Audit Logs
      </h2>

      <p className="text-sm text-slate-400 mb-5">
        Most recent 100 administrative operations.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400 border-b border-white/10">
            <tr>
              {['Time', 'Admin ID', 'Action', 'Target User', 'Details'].map(
                (label) => (
                  <th key={label} className="p-3">{label}</th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {auditLogs.map((log) => (
              <tr key={log.id} className="border-b border-white/5">
                <td className="p-3 whitespace-nowrap">
                  {formatDate(log.createdAt)}
                </td>
                <td className="p-3">{log.adminId}</td>
                <td className="p-3 text-cyan-400">{log.action}</td>
                <td className="p-3">{log.targetUserId ?? '—'}</td>
                <td className="p-3 text-slate-300">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!auditLogs.length && (
          <p className="text-center text-slate-400 p-8">
            No administrative activity recorded yet.
          </p>
        )}
      </div>
    </section>
  );

  const renderPage = () => {
    switch (page) {
      case 'engineers':
        return renderEngineers();
      case 'users':
        return renderUsers();
      case 'departments':
        return renderDepartments();
      case 'policies':
        return renderPolicies();
      case 'audit':
        return renderAudit();
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-[#111827] text-white">
      <aside className="lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-slate-900 border-r border-white/10 flex flex-col">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-600 rounded-xl">
              <ShieldCheckIcon className="w-6 h-6" />
            </div>

            <div>
              <h1 className="text-xl font-bold">AuraIT</h1>
              <p className="text-xs text-cyan-400">Admin Console</p>
            </div>
          </div>
        </div>

        <nav className="flex lg:flex-col overflow-x-auto p-3 gap-2 lg:flex-1">
          {navigation.map((item) => (
            <button
              key={item.id}
              onClick={() => changePage(item.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left whitespace-nowrap ${
                page === item.id
                  ? 'bg-cyan-500/15 text-cyan-400'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <p className="font-medium">{user?.name}</p>
          <p className="text-xs text-slate-400 mb-3">
            System Administrator
          </p>

          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      <main className="lg:ml-64 p-4 sm:p-6 lg:p-8">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-sm text-cyan-400 mb-1">
              System Administration
            </p>

            <h1 className="text-2xl sm:text-3xl font-bold">
              {navigation.find((item) => item.id === page)?.label}
            </h1>
          </div>

          <button
            disabled={loading || busy}
            onClick={refresh}
            className={`${secondaryButton} flex items-center gap-2`}
          >
            <ArrowPathIcon
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-5 p-4 bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl"
          >
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <ArrowPathIcon className="w-8 h-8 animate-spin text-cyan-400" />
          </div>
        ) : (
          renderPage()
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;