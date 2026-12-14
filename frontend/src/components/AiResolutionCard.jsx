import React from 'react';

import {
  SparklesIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

import {
  ENDPOINT_ACTIONS,
  getRecommendedAction,
} from '../services/endpointService';

const AiResolutionCard = ({
  resolutionResult,
  loading,
  error,
  ticketStatus,
}) => {
  const normalizedStatus = String(ticketStatus || '')
    .toUpperCase()
    .replace(/\s+/g, '_');

  const isResolved = ['RESOLVED', 'CLOSED'].includes(
    normalizedStatus
  );

  const cardClass =
    'bg-white/5 backdrop-blur-sm border border-cyan-500/20 rounded-2xl p-6 space-y-4';

  if (isResolved) {
    return (
      <div className={cardClass}>
        <div className="flex items-center gap-3">
          <CheckCircleIcon className="w-6 h-6 text-emerald-400" />
          <h2 className="text-lg font-semibold text-white">
            Ticket {normalizedStatus === 'CLOSED' ? 'Closed' : 'Resolved'}
          </h2>
        </div>

        <p className="text-sm text-white/60">
          This ticket is no longer active. Refer to the resolution
          notes and execution history for details.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={cardClass}>
        <div className="flex items-center gap-3">
          <ArrowPathIcon className="w-6 h-6 text-cyan-400 animate-spin" />
          <h2 className="text-lg font-semibold text-white">
            AI Resolution Recommendation
          </h2>
        </div>

        <p className="text-sm text-white/60">
          Analyzing the issue and evaluating resolution options...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cardClass}>
        <div className="flex items-center gap-3">
          <ExclamationTriangleIcon className="w-6 h-6 text-amber-400" />
          <h2 className="text-lg font-semibold text-amber-300">
            AI Recommendation Unavailable
          </h2>
        </div>

        <p className="text-sm text-white/60">
          {error || 'IT support can continue manual troubleshooting.'}
        </p>
      </div>
    );
  }

  if (!resolutionResult) return null;

  const {
    suggestedResolution,
    riskLevel = 'UNKNOWN',
    decision,
    status,
    reason,
  } = resolutionResult;

  const action = getRecommendedAction(resolutionResult);

  const policy = ENDPOINT_ACTIONS[action];

  const riskColors = {
    LOW: 'bg-emerald-500/10 text-emerald-400',
    MEDIUM: 'bg-amber-500/10 text-amber-400',
    HIGH: 'bg-red-500/10 text-red-400',
    UNKNOWN: 'bg-white/10 text-white/60',
  };

  return (
    <section className={`${cardClass} relative overflow-hidden`}>

      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-emerald-500 to-indigo-500" />

      <div className="flex items-center gap-3">

        <div className="p-2.5 rounded-xl bg-cyan-500/10">
          <SparklesIcon className="w-6 h-6 text-cyan-400" />
        </div>

        <div>
          <h2 className="text-lg font-bold text-white">
            AI Resolution Recommendation
          </h2>

          <p className="text-xs text-white/40">
            Powered by Resolution Agent
          </p>
        </div>

      </div>

      {suggestedResolution && (
        <div className="p-4 rounded-xl bg-black/20 border border-white/5 space-y-4">

          <div>
            <p className="text-xs text-white/40 uppercase">
              Suggested Action
            </p>

            <p className="text-lg font-semibold text-cyan-300 mt-1">
              {policy?.label ||
                String(
                  suggestedResolution.action ||
                  'Manual Troubleshooting'
                ).replace(/_/g, ' ')}
            </p>
          </div>

          {Array.isArray(suggestedResolution.steps) &&
            suggestedResolution.steps.length > 0 && (

              <div>
                <p className="text-xs text-white/40 uppercase mb-3">
                  Recommended Steps
                </p>

                <ol className="space-y-3">

                  {suggestedResolution.steps.map((step, index) => (

                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm text-white/70"
                    >

                      <span className="w-6 h-6 shrink-0 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center text-xs">
                        {index + 1}
                      </span>

                      <span>{step}</span>

                    </li>

                  ))}

                </ol>
              </div>
          )}

          {suggestedResolution.explanation && (
            <p className="text-sm text-white/50 border-t border-white/10 pt-3">
              {suggestedResolution.explanation}
            </p>
          )}

        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

        <div className="p-3 rounded-xl bg-white/5">

          <p className="text-xs text-white/40 mb-2">
            Risk Level
          </p>

          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            riskColors[riskLevel] || riskColors.UNKNOWN
          }`}>

            <ShieldCheckIcon className="w-4 h-4" />

            {riskLevel}

          </span>

        </div>

        <div className="p-3 rounded-xl bg-white/5">

          <p className="text-xs text-white/40 mb-2">
            Endpoint Support
          </p>

          <p className={`text-sm font-semibold ${
            policy ? 'text-cyan-300' : 'text-white/50'
          }`}>
            {policy ? 'Supported Action' : 'Manual Review'}
          </p>

        </div>

        <div className="p-3 rounded-xl bg-white/5">

          <p className="text-xs text-white/40 mb-2">
            Execution Requirement
          </p>

          <p className="text-sm font-semibold text-amber-300">
            {policy
              ? policy.remediation
                ? 'Engineer Approval + Consent'
                : 'Employee Consent'
              : 'IT Support Review'}
          </p>

        </div>

      </div>

      {(decision || status) && (
        <div className="flex flex-wrap gap-2 text-xs text-white/50">

          {decision && (
            <span className="px-3 py-1 rounded-full bg-white/5">
              AI Decision: {decision}
            </span>
          )}

          {status && (
            <span className="px-3 py-1 rounded-full bg-white/5">
              Assessment: {status}
            </span>
          )}

        </div>
      )}

      {reason && (
        <div className="flex items-start gap-2 text-sm text-white/60">

          <InformationCircleIcon className="w-5 h-5 shrink-0 text-cyan-400" />

          <p>{reason}</p>

        </div>
      )}

      <div className="p-4 rounded-xl bg-cyan-500/5 border border-cyan-500/15">

        <p className="text-sm text-cyan-300 font-semibold">
          {policy
            ? 'Controlled Endpoint Execution'
            : 'Manual Support Required'}
        </p>

        <p className="text-xs text-white/50 mt-2 leading-relaxed">

          {policy
            ? 'This is a supported endpoint action, not an authorization to execute. Use the Endpoint Execution panel to submit a request. Backend safety checks, required approval and employee consent still apply.'
            : 'The recommendation is not available as a supported endpoint action. An IT support engineer should review the issue.'}

        </p>

      </div>

    </section>
  );
};

export default AiResolutionCard;