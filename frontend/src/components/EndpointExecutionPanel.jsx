import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';

import { Link } from 'react-router-dom';

import {
  ComputerDesktopIcon,
  ShieldCheckIcon,
  ArrowPathIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  CommandLineIcon,
} from '@heroicons/react/24/outline';

import { useAuth } from '../context/AuthContext';

import {
  endpointService,
  ENDPOINT_ACTIONS,
  ACTIVE_EXECUTION_STATUSES,
  getRecommendedAction,
} from '../services/endpointService';

const STATUS_CONFIG = {
  PENDING_APPROVAL: {
    label: 'Awaiting Engineer Approval',
    color: 'text-amber-400 bg-amber-500/10',
    message: 'The assigned IT engineer must review this request.',
  },
  QUEUED: {
    label: 'Queued for Endpoint',
    color: 'text-cyan-400 bg-cyan-500/10',
    message: 'Start the endpoint agent and select Poll for Job.',
  },
  AWAITING_CONSENT: {
    label: 'Awaiting Employee Consent',
    color: 'text-amber-400 bg-amber-500/10',
    message: 'Confirm the action in your endpoint agent terminal.',
  },
  EXECUTING: {
    label: 'Executing',
    color: 'text-blue-400 bg-blue-500/10',
    message: 'The endpoint agent is performing the authorized action.',
  },
  AWAITING_VERIFICATION: {
    label: 'Awaiting Outcome Verification',
    color: 'text-purple-400 bg-purple-500/10',
    message: 'The action completed. The employee must check the original issue.',
  },
  DIAGNOSTIC_COMPLETED: {
    label: 'Diagnostic Completed',
    color: 'text-cyan-400 bg-cyan-500/10',
    message: 'Diagnostic information collected. The ticket remains unresolved.',
  },
  VERIFIED: {
    label: 'Resolution Verified',
    color: 'text-emerald-400 bg-emerald-500/10',
    message: 'The employee confirmed that the original issue was resolved.',
  },
  FAILED: {
    label: 'Failed / Issue Persists',
    color: 'text-red-400 bg-red-500/10',
    message: 'Further troubleshooting by IT support is required.',
  },
  REJECTED: {
    label: 'Rejected',
    color: 'text-red-400 bg-red-500/10',
    message: 'The request was rejected or consent was denied.',
  },
  CANCELLED: {
    label: 'Cancelled',
    color: 'text-white/50 bg-white/5',
    message: 'The execution request was cancelled.',
  },
  EXPIRED: {
    label: 'Expired',
    color: 'text-white/50 bg-white/5',
    message: 'The execution request expired.',
  },
};

const inputClass =
  'w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/40';

const buttonClass =
  'px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

const parseResult = (value) => {
  if (!value) return null;

  if (typeof value === 'object') return value;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const formatDate = (value) => {
  if (!value) return 'Not available';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
};

const ExecutionCard = ({
  execution,
  isEmployee,
  canReview,
  busy,
  onReview,
  onCancel,
  onVerify,
}) => {
  const [notes, setNotes] = useState('');

  const config = STATUS_CONFIG[execution.status] || {
    label: execution.status,
    color: 'text-white/60 bg-white/5',
    message: '',
  };

  const result = parseResult(execution.executionResult);

  const verification = parseResult(
    execution.verificationResult
  );

  const policy = ENDPOINT_ACTIONS[execution.action];

  const canCancel =
    isEmployee &&
    [
      'PENDING_APPROVAL',
      'QUEUED',
      'AWAITING_CONSENT',
    ].includes(execution.status);

  const showApproval =
    canReview &&
    execution.status === 'PENDING_APPROVAL';

  const showVerification =
    isEmployee &&
    execution.status === 'AWAITING_VERIFICATION';

  const submitDecision = async (callback, decision) => {
    if (!notes.trim()) return;

    const succeeded = await callback(
      execution.requestId,
      decision,
      notes.trim()
    );

    if (succeeded) setNotes('');
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4 space-y-4">

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h4 className="font-semibold text-white">
            {policy?.label || execution.action}
          </h4>

          <p className="text-xs text-white/40 mt-1">
            Device: {execution.deviceName || execution.deviceId}
          </p>

          <p className="text-xs text-white/30 mt-1">
            Requested: {formatDate(execution.createdAt)}
          </p>
        </div>

        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${config.color}`}>
          {config.label}
        </span>
      </div>

      <p className="text-sm text-white/60">
        {config.message}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">

        {[
          ['Risk', execution.riskLevel],
          [
            'Approval',
            execution.requiresApproval
              ? execution.approvalGranted
                ? 'Granted'
                : 'Required'
              : 'Not required',
          ],
          [
            'Consent',
            execution.userConsent
              ? 'Granted'
              : 'Not granted',
          ],
          [
            'Issue resolved',
            execution.issueResolved ? 'Yes' : 'No',
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="p-3 rounded-lg bg-black/20"
          >
            <p className="text-xs text-white/40">
              {label}
            </p>

            <p className="text-sm text-white font-medium mt-1">
              {value}
            </p>
          </div>
        ))}

      </div>

      {execution.approvalNotes && (
        <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
          <p className="text-xs text-indigo-300 font-semibold">
            Engineer Review
          </p>

          <p className="text-sm text-white/70 mt-1">
            {execution.approvalNotes}
          </p>
        </div>
      )}

      {execution.failureReason && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-300">
          {execution.failureReason}
        </div>
      )}

      {result && (
        <div className="rounded-xl bg-black/20 border border-white/5 p-4">

          <div className="flex items-center gap-2 mb-2">
            <CommandLineIcon className="w-5 h-5 text-cyan-400" />

            <h5 className="text-sm font-semibold text-white">
              Endpoint Execution Evidence
            </h5>
          </div>

          <p className="text-sm text-white/70">
            {result.message}
          </p>

          {result.details?.freePercentage != null && (
            <p className="text-sm text-cyan-300 mt-2">
              Available disk space: {result.details.freePercentage}%
            </p>
          )}

          {result.details?.verificationStatus && (
            <p className="text-sm text-amber-300 mt-2">
              Technical outcome: {result.details.verificationStatus.replace(/_/g, ' ')}
            </p>
          )}

          <details className="mt-3">
            <summary className="cursor-pointer text-xs text-cyan-400">
              View technical details
            </summary>

            <pre className="mt-2 p-3 rounded-lg bg-black/30 text-xs text-white/60 overflow-auto max-h-64 whitespace-pre-wrap break-all">
              {JSON.stringify(result, null, 2)}
            </pre>
          </details>
        </div>
      )}

      {verification && (
        <div className="rounded-lg p-3 bg-white/5 border border-white/10">

          <p className="text-sm font-semibold text-white">
            Employee Outcome Verification
          </p>

          <p className="text-sm text-white/60 mt-1">
            {verification.employeeNotes}
          </p>

          <p className="text-xs text-white/40 mt-2">
            Source: Employee confirmation
          </p>
        </div>
      )}

      {showApproval && (
        <div className="space-y-3 border-t border-white/10 pt-4">

          <h5 className="text-sm font-semibold text-amber-300">
            Engineer Approval Required
          </h5>

          <p className="text-xs text-white/50">
            Review the ticket, selected device and proposed action.
            Approval does not replace employee consent.
          </p>

          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Enter your approval or rejection reason..."
            maxLength={1000}
            rows={3}
            className={inputClass}
            disabled={busy}
          />

          <div className="flex flex-wrap gap-2">
            <button
              disabled={busy || !notes.trim()}
              onClick={() => submitDecision(onReview, true)}
              className={`${buttonClass} bg-emerald-600 hover:bg-emerald-500 text-white`}
            >
              Approve Remediation
            </button>

            <button
              disabled={busy || !notes.trim()}
              onClick={() => submitDecision(onReview, false)}
              className={`${buttonClass} bg-red-500/15 hover:bg-red-500/25 text-red-300`}
            >
              Reject Request
            </button>
          </div>
        </div>
      )}

      {showVerification && (
        <div className="space-y-3 border-t border-white/10 pt-4">

          <h5 className="text-sm font-semibold text-purple-300">
            Is your original issue fixed?
          </h5>

          <p className="text-xs text-white/60">
            Test the original problem on your computer before
            confirming. Successful command execution alone does
            not prove that the issue has been resolved.
          </p>

          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Describe what happened when you tested the original issue..."
            maxLength={1000}
            rows={3}
            className={inputClass}
            disabled={busy}
          />

          <div className="flex flex-wrap gap-2">
            <button
              disabled={busy || !notes.trim()}
              onClick={() => submitDecision(onVerify, true)}
              className={`${buttonClass} bg-emerald-600 hover:bg-emerald-500 text-white`}
            >
              Yes, Issue Resolved
            </button>

            <button
              disabled={busy || !notes.trim()}
              onClick={() => submitDecision(onVerify, false)}
              className={`${buttonClass} bg-amber-500/15 hover:bg-amber-500/25 text-amber-300`}
            >
              No, Issue Still Exists
            </button>
          </div>
        </div>
      )}

      {canCancel && (
        <button
          disabled={busy}
          onClick={() => {
            if (window.confirm('Cancel this execution request?')) {
              onCancel(execution.requestId);
            }
          }}
          className={`${buttonClass} bg-white/5 hover:bg-white/10 text-white/60`}
        >
          Cancel Request
        </button>
      )}

    </div>
  );
};

const EndpointExecutionPanel = ({
  ticket,
  ticketId,
  resolutionResult,
  onTicketUpdated,
}) => {
  const { user } = useAuth();

  const id = ticketId || ticket?.id;

  const isEmployee = user?.role === 'Employee';

  const isSupport = user?.role === 'Support Engineer';

  const isOwner =
    isEmployee &&
    String(ticket?.createdBy?.id) === String(user?.id);

  const canReview =
    isSupport &&
    String(ticket?.assignedTo?.id) === String(user?.id);

  const canView = Boolean(id && (isOwner || canReview));

  const [devices, setDevices] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [lastRefresh, setLastRefresh] = useState(null);

  const inFlight = useRef(false);
  const actionLock = useRef(false);
  const refreshGeneration = useRef(0);

  const recommendedAction = getRecommendedAction(
    resolutionResult || ticket?.resolutionResult
  );

  const recommendedPolicy =
    ENDPOINT_ACTIONS[recommendedAction];

  const ticketStatus = String(ticket?.status || '')
    .toUpperCase()
    .replace(/\s+/g, '_');

  const ticketClosed = ['RESOLVED', 'CLOSED'].includes(
    ticketStatus
  );

  const activeExecution = executions.some((execution) =>
    ACTIVE_EXECUTION_STATUSES.includes(execution.status)
  );

  const activeDevices = devices.filter(
    (device) => device.active === true
  );

  const refresh = useCallback(async () => {
    if (!canView || inFlight.current || actionLock.current) {
      return;
    }

    const generation = refreshGeneration.current;

    inFlight.current = true;

    try {
      const history = isOwner
        ? await endpointService.getTicketExecutions(id)
        : await endpointService.getTicketApprovals(id);

      if (generation !== refreshGeneration.current) return;

      setExecutions(
        Array.isArray(history) ? history : history?.content || []
      );

      if (isOwner) {
        const deviceList = await endpointService.getMyDevices();

        if (generation !== refreshGeneration.current) return;

        setDevices(
          Array.isArray(deviceList)
            ? deviceList
            : deviceList?.content || []
        );
      }

      setLastRefresh(new Date());
      setError('');
    } catch (err) {
      if (generation === refreshGeneration.current) {
        setError(err.message || 'Unable to load endpoint information.');
      }
    } finally {
      inFlight.current = false;

      if (generation === refreshGeneration.current) {
        setLoading(false);
      }
    }
  }, [id, isOwner, canView]);

  useEffect(() => {
    refreshGeneration.current += 1;

    setDevices([]);
    setExecutions([]);
    setSelectedDevice('');
    setError('');
    setMessage('');
    setLoading(true);

    if (!canView) return;

    refresh();

    const timer = setInterval(refresh, 5000);

    return () => {
      refreshGeneration.current += 1;
      clearInterval(timer);
    };
  }, [refresh, canView]);

  const performAction = async (callback, successMessage) => {
    if (actionLock.current) return false;

    actionLock.current = true;
    refreshGeneration.current += 1;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const updated = await callback();

      if (updated?.requestId) {
        setExecutions((previous) => [
          updated,
          ...previous.filter(
            (item) => item.requestId !== updated.requestId
          ),
        ]);
      }

      setMessage(successMessage);

      return true;
    } catch (err) {
      setError(err.message || 'The request could not be completed.');
      return false;
    } finally {
      actionLock.current = false;
      setBusy(false);
      refresh();
    }
  };

  const createRequest = () => {
    if (
      !isOwner ||
      !recommendedAction ||
      !selectedDevice ||
      activeExecution ||
      ticketClosed
    ) {
      return;
    }

    if (
      !activeDevices.some(
        (device) => device.deviceId === selectedDevice
      )
    ) {
      setError('Please select an active registered device.');
      return;
    }

    performAction(
      () =>
        endpointService.createExecution(
          id,
          selectedDevice,
          recommendedAction
        ),
      recommendedPolicy.remediation
        ? 'Remediation requested. Awaiting engineer approval.'
        : 'Diagnostic requested. Waiting for your endpoint agent.'
    );
  };

  const reviewRequest = (requestId, approved, notes) =>
    performAction(
      () =>
        endpointService.reviewExecution(
          requestId,
          approved,
          notes
        ),
      approved
        ? 'Remediation approved.'
        : 'Remediation rejected.'
    );

  const cancelRequest = (requestId) =>
    performAction(
      () => endpointService.cancelExecution(requestId),
      'Execution request cancelled.'
    );

  const verifyRequest = async (
    requestId,
    issueResolved,
    notes
  ) => {
    const succeeded = await performAction(
      () =>
        endpointService.verifyExecution(
          requestId,
          issueResolved,
          notes
        ),
      issueResolved
        ? 'Outcome verified. Ticket resolution confirmed.'
        : 'Issue still exists. IT support must continue troubleshooting.'
    );

    if (succeeded && onTicketUpdated) {
      try {
        await onTicketUpdated();
      } catch {
        setMessage(
          'Verification saved. Refresh the ticket page to see its latest status.'
        );
      }
    }

    return succeeded;
  };

  if (!canView) return null;

  return (
    <section className="bg-white/5 border border-cyan-500/20 rounded-2xl p-6 space-y-5">

      <div className="flex items-center justify-between gap-3 flex-wrap">

        <div className="flex items-center gap-3">

          <div className="p-2.5 rounded-xl bg-cyan-500/10">
            <ComputerDesktopIcon className="w-6 h-6 text-cyan-400" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-white">
              Endpoint Execution
            </h2>

            <p className="text-xs text-white/40">
              Controlled diagnostics and approved remediation
            </p>
          </div>

        </div>

        <button
          onClick={refresh}
          disabled={busy}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-400"
          title="Refresh execution status"
        >
          <ArrowPathIcon className="w-5 h-5" />
        </button>

      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-300">
          <ExclamationTriangleIcon className="w-5 h-5 shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-sm text-emerald-300">
          <CheckCircleIcon className="w-5 h-5 shrink-0" />
          {message}
        </div>
      )}

      {loading && (
        <p className="text-sm text-white/50">
          Loading endpoint information...
        </p>
      )}

      {isOwner && !ticketClosed && !loading && (

        <div className="space-y-4">

          {activeExecution ? (
            <div className="p-3 rounded-xl bg-amber-500/10 text-sm text-amber-300">
              An execution request is already active for this ticket.
            </div>
          ) : recommendedAction ? (

            <div className="p-4 rounded-xl border border-white/10 bg-black/10 space-y-4">

              <div className="flex items-start gap-3">
                <ShieldCheckIcon className="w-6 h-6 text-cyan-400 shrink-0" />

                <div>
                  <p className="text-sm font-semibold text-white">
                    {recommendedPolicy.label}
                  </p>

                  <p className="text-xs text-white/50 mt-1">
                    {recommendedPolicy.risk} risk · {
                      recommendedPolicy.remediation
                        ? 'Engineer approval and administrator access required'
                        : 'Read-only diagnostic'
                    }
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs text-white/50 mb-2">
                  Select the affected device
                </label>

                <select
                  value={selectedDevice}
                  onChange={(event) =>
                    setSelectedDevice(event.target.value)
                  }
                  className={inputClass}
                  disabled={busy}
                >
                  <option value="">
                    Select a registered device
                  </option>

                  {activeDevices.map((device) => (
                    <option
                      key={device.deviceId}
                      value={device.deviceId}
                    >
                      {device.deviceName}
                    </option>
                  ))}
                </select>
              </div>

              {activeDevices.length === 0 && (
                <p className="text-sm text-amber-300">
                  No active device found.{' '}

                  <Link
                    to="/devices"
                    className="text-cyan-400 underline"
                  >
                    Register a device
                  </Link>
                </p>
              )}

              <p className="text-xs text-white/50">
                The action will only execute after the endpoint
                agent receives backend authorization and your
                explicit consent.
              </p>

              <button
                disabled={
                  busy ||
                  !selectedDevice ||
                  Boolean(error)
                }
                onClick={createRequest}
                className={`${buttonClass} bg-gradient-to-r from-cyan-600 to-emerald-600 text-white w-full`}
              >
                {busy
                  ? 'Submitting...'
                  : recommendedPolicy.remediation
                    ? 'Request Remediation'
                    : 'Request Diagnostic'}
              </button>

            </div>

          ) : (
            <div className="p-3 rounded-xl bg-white/5 text-sm text-white/50">
              No supported endpoint action is available for the
              current AI recommendation. IT support can continue
              manual troubleshooting.
            </div>
          )}

        </div>
      )}

      <div className="space-y-3">

        <div className="flex items-center gap-2">
          <ClockIcon className="w-5 h-5 text-white/40" />

          <h3 className="text-sm font-semibold text-white">
            Execution History
          </h3>
        </div>

        {!loading && executions.length === 0 && (
          <p className="text-sm text-white/40">
            No execution requests yet.
          </p>
        )}

        {executions.map((execution) => (
          <ExecutionCard
            key={execution.requestId}
            execution={execution}
            isEmployee={isOwner}
            canReview={canReview}
            busy={busy}
            onReview={reviewRequest}
            onCancel={cancelRequest}
            onVerify={verifyRequest}
          />
        ))}

      </div>

      {lastRefresh && (
        <p className="text-xs text-white/30">
          Last refreshed: {lastRefresh.toLocaleTimeString()}
          {' · '}Updates automatically every 5 seconds
        </p>
      )}

    </section>
  );
};

export default EndpointExecutionPanel;