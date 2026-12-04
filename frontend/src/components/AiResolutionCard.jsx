import React from 'react';
import {
  SparklesIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ClockIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

const AiResolutionCard = ({ resolutionResult, loading, error, ticketStatus, onExecuteResolution, resolving }) => {
  if (loading) {
    return (
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 relative overflow-hidden">
        <div className="flex items-center gap-3 mb-4">
          <SparklesIcon className="w-6 h-6 text-cyan-400 animate-spin" />
          <h2 className="text-lg font-semibold text-white">AI Resolution Recommendation</h2>
        </div>
        <div className="flex items-center gap-3 py-6 justify-center text-cyan-300/80">
          <ArrowPathIcon className="w-5 h-5 animate-spin" />
          <span className="text-sm font-medium">AI is analyzing the ticket and generating a safe resolution...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white/5 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-2 text-amber-400">
          <ExclamationTriangleIcon className="w-6 h-6" />
          <h2 className="text-lg font-semibold">AI Resolution Service Unavailable</h2>
        </div>
        <p className="text-sm text-white/70">
          {error || 'AI Resolution Service is currently unavailable. Please assign this ticket to a support engineer.'}
        </p>
        <p className="text-xs text-white/40 mt-2">
          Note: To enable live LLM candidate generation, set your <code className="bg-white/10 px-1 py-0.5 rounded text-cyan-300">GEMINI_API_KEY</code> in <code className="bg-white/10 px-1 py-0.5 rounded text-cyan-300">ai-service/.env</code>.
        </p>
      </div>
    );
  }

  if (!resolutionResult) return null;

  const {
    decision,
    riskLevel = 'UNKNOWN',
    suggestedResolution,
    automationAllowed = false,
    requiresApproval = false,
    status = 'HUMAN_REVIEW_REQUIRED',
    reason = ''
  } = resolutionResult;

  const isResolved = ticketStatus === 'RESOLVED' || ticketStatus === 'Resolved' || ticketStatus === 'CLOSED' || ticketStatus === 'Closed';

  // Color mappings for Risk Level
  const riskBadgeConfig = {
    LOW: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30', label: 'LOW' },
    MEDIUM: { color: 'bg-amber-500/10 text-amber-400 border-amber-500/30', label: 'MEDIUM' },
    HIGH: { color: 'bg-red-500/10 text-red-400 border-red-500/30', label: 'HIGH' },
    UNKNOWN: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/30', label: 'UNKNOWN' }
  };

  const currentRiskConfig = riskBadgeConfig[riskLevel] || riskBadgeConfig.UNKNOWN;

  // Automation Badge
  const isEligible = Boolean(automationAllowed) || decision === 'AUTOMATE' || status === 'RESOLUTION_READY';

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-6 relative overflow-hidden shadow-lg shadow-cyan-950/20">
      {/* Top Accent Gradient */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-emerald-500 to-indigo-500" />

      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
            <SparklesIcon className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">AI Resolution Recommendation</h2>
            <p className="text-xs text-white/40">Powered by Resolution Agent</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Status Badge */}
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-cyan-300 border border-cyan-500/20">
            {isResolved ? 'RESOLVED' : status}
          </span>
        </div>
      </div>

      {/* Suggested Action & Steps */}
      {suggestedResolution && (
        <div className="space-y-4 mb-6 bg-white/[0.02] p-4 rounded-xl border border-white/5">
          <div>
            <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Action</span>
            <p className="text-base font-semibold text-cyan-300 mt-0.5">
              {suggestedResolution.action ? suggestedResolution.action.replace(/_/g, ' ') : 'General Troubleshooting'}
            </p>
          </div>

          {suggestedResolution.steps && suggestedResolution.steps.length > 0 && (
            <div>
              <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Steps</span>
              <ol className="mt-2 space-y-2">
                {suggestedResolution.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-white/80">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-bold flex items-center justify-center mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {suggestedResolution.explanation && (
            <div className="pt-2 border-t border-white/5">
              <p className="text-xs text-white/50 italic">{suggestedResolution.explanation}</p>
            </div>
          )}
        </div>
      )}

      {/* Risk & Automation Property Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
        {/* Risk Level */}
        <div>
          <span className="text-xs text-white/40 block mb-1">Risk Level</span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${currentRiskConfig.color}`}>
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            {currentRiskConfig.label}
          </span>
        </div>

        {/* Automation Eligibility */}
        <div>
          <span className="text-xs text-white/40 block mb-1">Automation Eligibility</span>
          {isEligible ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <CheckCircleIcon className="w-3.5 h-3.5 text-emerald-400" />
              Automation Eligible
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20">
              <ExclamationTriangleIcon className="w-3.5 h-3.5 text-red-400" />
              Not Allowed
            </span>
          )}
        </div>

        {/* Requirements */}
        <div>
          <span className="text-xs text-white/40 block mb-1">Approval Requirement</span>
          {requiresApproval ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <ClockIcon className="w-3.5 h-3.5" />
              Approval Required
            </span>
          ) : isEligible ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Auto-Approve Ready
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/5 text-white/60 border border-white/10">
              Human Review Required
            </span>
          )}
        </div>
      </div>

      {/* Resolution Action Button / Resolved Banner */}
      {isResolved ? (
        <div className="mt-4 pt-3 border-t border-white/10 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
            <span>✅ Ticket Automatically Resolved — Resolved by Resolution Agent</span>
          </div>
          <span className="bg-emerald-500/20 px-2 py-0.5 rounded font-bold uppercase text-[10px]">Status: RESOLVED</span>
        </div>
      ) : isEligible && (
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs text-white/60">Execution ready via Resolution Agent.</span>
          <button
            onClick={onExecuteResolution}
            disabled={resolving}
            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
          >
            {resolving ? (
              <>
                <ArrowPathIcon className="w-4 h-4 animate-spin" />
                <span>Executing...</span>
              </>
            ) : (
              <span>⚡ Resolve Automatically</span>
            )}
          </button>
        </div>
      )}

      {/* Reason Footer */}
      {reason && (
        <div className="mt-4 pt-3 border-t border-white/10 flex items-start gap-2">
          <InformationCircleIcon className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-white/60 leading-relaxed">
            <span className="font-semibold text-white/80">Reason: </span>
            {reason}
          </p>
        </div>
      )}
    </div>
  );
};

export default AiResolutionCard;
