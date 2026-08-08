import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import {
  SparklesIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  CloudArrowUpIcon,
  ArrowPathIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';
import { ticketService } from '../../services/ticketService';
import { useNotification } from '../../context/NotificationContext';

const CATEGORIES = ['Network', 'Hardware', 'Software', 'Email', 'VPN', 'Password', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const CreateTicket = () => {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState('');

  // AI predictions state
  const [aiSuggestedCategory, setAiSuggestedCategory] = useState('');
  const [aiSuggestedPriority, setAiSuggestedPriority] = useState('');
  const [aiDuplicateAlert, setAiDuplicateAlert] = useState(false);

  // Similar Issues State
  const [similarIssues, setSimilarIssues] = useState([]);
  const [showSimilarIssues, setShowSimilarIssues] = useState(false);
  const [ticketPayloadToSubmit, setTicketPayloadToSubmit] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      category: '',
      priority: '',
      title: '',
      description: '',
    },
  });

  const titleVal = watch('title');
  const descriptionVal = watch('description');

  const [aiConfidence, setAiConfidence] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);

  // Real-time AI classification from Gemini API
  useEffect(() => {
    if (!titleVal || titleVal.trim().length < 4) {
      setAiSuggestedCategory('');
      setAiSuggestedPriority('');
      setAiConfidence(null);
      setAiDuplicateAlert(false);
      return;
    }

    const timer = setTimeout(async () => {
      setAiAnalyzing(true);
      const result = await ticketService.analyzeTicket(titleVal, descriptionVal || '');
      setAiAnalyzing(false);
      if (result) {
        const catMap = { NETWORK: 'Network', HARDWARE: 'Hardware', SOFTWARE: 'Software', EMAIL: 'Email', VPN: 'VPN', PASSWORD: 'Password', OTHER: 'Other' };
        const priMap = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', CRITICAL: 'Critical' };

        const predictedCat = catMap[result.category] || result.category || 'Other';
        const predictedPri = priMap[result.priority] || result.priority || 'Medium';

        setAiSuggestedCategory(predictedCat);
        setAiSuggestedPriority(predictedPri);
        if (result.classificationConfidence) {
          setAiConfidence(Math.round(result.classificationConfidence * 100));
        }

        if (result.isDuplicate || result.possibleDuplicateOfTicketId) {
          setAiDuplicateAlert(true);
        } else {
          setAiDuplicateAlert(false);
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [titleVal, descriptionVal]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileName(file.name);
    }
  };

  const applyAiCategory = () => {
    if (aiSuggestedCategory) {
      setValue('category', aiSuggestedCategory, { shouldValidate: true });
      showNotification(`Applied AI Category: ${aiSuggestedCategory}`, 'info');
    }
  };

  const applyAiPriority = () => {
    if (aiSuggestedPriority) {
      setValue('priority', aiSuggestedPriority, { shouldValidate: true });
      showNotification(`Applied AI Priority: ${aiSuggestedPriority}`, 'info');
    }
  };

  const handleResetForm = () => {
    reset();
    setFileName('');
    setAiSuggestedCategory('');
    setAiSuggestedPriority('');
    setAiDuplicateAlert(false);
    showNotification('Form cleared', 'info');
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const finalCat = data.category || aiSuggestedCategory || 'Other';
      const finalPri = data.priority || aiSuggestedPriority || 'Medium';

      const ticketPayload = {
        title: data.title,
        description: data.description,
        category: finalCat,
        priority: finalPri,
        attachmentName: fileName || null,
      };

      const similarResponse = await ticketService.checkSimilar(ticketPayload);
      const highSim = similarResponse.filter(issue => issue.similarityScore >= 0.75);
      
      if (highSim.length > 0) {
          setSimilarIssues(highSim);
          setTicketPayloadToSubmit(ticketPayload);
          setShowSimilarIssues(true);
      } else {
          await submitFinalTicket(ticketPayload);
      }
    } catch (err) {
      showNotification(err.message || 'Failed to check similar issues', 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitFinalTicket = async (payload) => {
    setLoading(true);
    try {
      const response = await ticketService.create(payload);
      if (response && response.knowledgeMatchFound) {
        setSimilarIssues([
          {
            issue: response.title || payload.title,
            resolution: response.knowledgeSolution || 'An existing solution was found in the Knowledge Base.',
            similarityScore: response.knowledgeSimilarity || 0.85,
          },
        ]);
        setTicketPayloadToSubmit({ ...payload, forceCreate: true });
        setShowSimilarIssues(true);
        showNotification('Knowledge base solution found! Please review before creating a ticket.', 'info');
      } else {
        showNotification('Ticket submitted successfully!', 'success');
        navigate('/tickets/my');
      }
    } catch (err) {
      showNotification(err.message || 'Failed to submit ticket', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSolvedMyProblem = () => {
    setShowSimilarIssues(false);
    handleResetForm();
    showNotification('Great! We are glad the solution helped.', 'success');
    navigate('/tickets/my');
  };

  const handleCreateAnyway = () => {
    setShowSimilarIssues(false);
    if (ticketPayloadToSubmit) {
      submitFinalTicket(ticketPayloadToSubmit);
    }
  };

  return (
    <div className="min-h-screen bg-[#111827] p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <DocumentTextIcon className="w-8 h-8 text-cyan-400" />
            Create IT Support Ticket
          </h1>
          <p className="text-white/50 mt-1">
            Describe the problem you are experiencing and our IT Support team will resolve it.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Container */}
          <div className="lg:col-span-2">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className="space-y-5">
                  {/* Title */}
                  <div>
                    <label className="block text-sm font-medium text-white/60 mb-1.5">
                      Ticket Title *
                    </label>
                    <input
                      type="text"
                      className={`w-full px-4 py-3 bg-white/5 border ${
                        errors.title ? 'border-red-500/50' : 'border-white/10'
                      } rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent transition-all duration-200`}
                      placeholder="Short summary of the issue (e.g. Printer jammed on 3rd floor)"
                      {...register('title', { required: 'Title is required' })}
                    />
                    {errors.title && (
                      <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-white/60 mb-1.5">
                      Description *
                    </label>
                    <textarea
                      rows={6}
                      className={`w-full px-4 py-3 bg-white/5 border ${
                        errors.description ? 'border-red-500/50' : 'border-white/10'
                      } rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent transition-all duration-200 resize-none`}
                      placeholder="Provide details about the issue. Include error codes, location, or circumstances if applicable."
                      {...register('description', { required: 'Description is required' })}
                    />
                    {errors.description && (
                      <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>
                    )}
                  </div>

                  {/* Category and Priority */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-white/60 mb-1.5 flex justify-between">
                        <span>Category</span>
                        <span className="text-xs text-cyan-400 font-normal">AI Auto-Predictable</span>
                      </label>
                      <select
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent appearance-none transition-all duration-200"
                        {...register('category')}
                      >
                        <option value="" className="bg-[#111827]">Auto-Predict by AI (or Select)</option>
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat} className="bg-[#111827]">
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-white/60 mb-1.5 flex justify-between">
                        <span>Priority</span>
                        <span className="text-xs text-cyan-400 font-normal">AI Auto-Predictable</span>
                      </label>
                      <select
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-transparent appearance-none transition-all duration-200"
                        {...register('priority')}
                      >
                        <option value="" className="bg-[#111827]">Auto-Predict by AI (or Select)</option>
                        {PRIORITIES.map((pri) => (
                          <option key={pri} value={pri} className="bg-[#111827]">
                            {pri}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-white/60 mb-1.5">
                      Attachment (Optional)
                    </label>
                    <div className="flex items-center gap-3 flex-wrap">
                      <label className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer">
                        <CloudArrowUpIcon className="w-5 h-5" />
                        <span>Choose File</span>
                        <input
                          type="file"
                          hidden
                          onChange={handleFileChange}
                          accept=".pdf,.png,.jpg,.jpeg,.txt,.log,.zip"
                        />
                      </label>
                      <span className="text-sm text-white/40">
                        {fileName || 'No file chosen (Max: 5MB)'}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-white/10 pt-4 flex flex-col sm:flex-row justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <ArrowPathIcon className="w-5 h-5" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 transition-all duration-300 hover:shadow-cyan-500/40 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <PaperAirplaneIcon className="w-5 h-5" />
                          <span>Submit Ticket</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* AI Helper Panel */}
          <div className="lg:col-span-1">
            <div className="space-y-4">
              {/* AI Helper Card */}
              <div className="bg-gradient-to-br from-indigo-500/5 to-purple-500/5 backdrop-blur-sm border border-indigo-500/20 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <SparklesIcon className="w-6 h-6 text-cyan-400" />
                    <h3 className="text-lg font-bold text-white">AuraAI Helper</h3>
                  </div>
                  {aiAnalyzing && (
                    <span className="text-xs text-cyan-400 flex items-center gap-1 font-medium animate-pulse">
                      <div className="w-2.5 h-2.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                      Analyzing...
                    </span>
                  )}
                </div>

                <p className="text-sm text-white/50 mb-4">
                  Real-time Gemini AI predicts optimal category, priority, and confidence for your request.
                </p>

                {aiConfidence !== null && (
                  <div className="mb-4 p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-between text-xs">
                    <span className="text-cyan-300 font-semibold">Gemini LLM Confidence</span>
                    <span className={`px-2 py-0.5 rounded font-mono font-bold ${aiConfidence < 60 ? 'bg-orange-500/20 text-orange-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                      {aiConfidence}% {aiConfidence < 60 ? '(Needs Review)' : ''}
                    </span>
                  </div>
                )}

                <div className="space-y-4">
                  {/* AI Category */}
                  <div>
                    <p className="text-xs font-semibold text-white/30 uppercase tracking-wider">AI Suggested Category</p>
                    {aiSuggestedCategory ? (
                      <div className="flex items-center justify-between gap-2 mt-1 p-2 bg-white/5 rounded-lg">
                        <span className="text-sm text-cyan-400 font-medium">{aiSuggestedCategory}</span>
                        <span className="text-xs text-white/30">(Gemini predicted)</span>
                        <button
                          type="button"
                          onClick={applyAiCategory}
                          className="px-3 py-1 text-xs bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-white/30 italic mt-1">Type title to analyze with Gemini...</p>
                    )}
                  </div>

                  <div className="border-t border-white/10" />

                  {/* AI Priority */}
                  <div>
                    <p className="text-xs font-semibold text-white/30 uppercase tracking-wider">AI Suggested Priority</p>
                    {aiSuggestedPriority ? (
                      <div className="flex items-center justify-between gap-2 mt-1 p-2 bg-white/5 rounded-lg">
                        <span className="text-sm text-cyan-400 font-medium">{aiSuggestedPriority}</span>
                        <span className="text-xs text-white/30">(Gemini evaluated)</span>
                        <button
                          type="button"
                          onClick={applyAiPriority}
                          className="px-3 py-1 text-xs bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-white/30 italic mt-1">Write details to evaluate priority...</p>
                    )}
                  </div>

                  {aiSuggestedCategory && aiSuggestedPriority && (
                    <button
                      type="button"
                      onClick={() => {
                        applyAiCategory();
                        applyAiPriority();
                      }}
                      className="w-full mt-2 py-2 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 hover:from-indigo-500/30 hover:to-purple-500/30 border border-indigo-500/40 text-cyan-300 text-xs font-bold rounded-xl transition-all"
                    >
                      ✨ Apply All AI Suggestions
                    </button>
                  )}
                </div>
              </div>

              {/* AI Duplicate Alert */}
              {aiDuplicateAlert && (
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4">
                  <div className="flex items-start gap-3">
                    <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold text-yellow-400">Potential Duplicate Ticket</h4>
                      <p className="text-xs text-white/50 mt-1">
                        AuraAI noticed a similar VPN ticket (<strong className="text-white/70">TKT-1001</strong>) was recently filed. You may want to review it instead of creating a duplicate.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Similar Issues Modal */}
      {showSimilarIssues && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b border-white/10 flex items-center justify-between bg-cyan-500/5">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <SparklesIcon className="w-6 h-6 text-cyan-400" />
                A similar solution was found. Try this before creating a ticket.
              </h2>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-6">
                {similarIssues.map((issue, idx) => (
                  <div key={idx} className="bg-white/5 border border-white/10 rounded-xl p-5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 px-3 py-1 bg-cyan-500/20 text-cyan-400 text-xs font-semibold rounded-bl-lg">
                      {Math.round(issue.similarityScore * 100)}% Match
                    </div>
                    <h3 className="text-lg font-semibold text-white pr-20">{issue.issue}</h3>
                    
                    <div className="mt-4">
                      <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Resolution</p>
                      <div className="text-sm text-white/80 bg-black/30 p-3 rounded-lg border border-white/5 whitespace-pre-wrap">
                        {issue.resolution}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="p-5 border-t border-white/10 bg-black/40 flex flex-col sm:flex-row justify-end gap-3">
              <button
                onClick={handleCreateAnyway}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium rounded-xl transition-colors"
                disabled={loading}
              >
                Create Ticket Anyway
              </button>
              <button
                onClick={handleSolvedMyProblem}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-cyan-500/30 transition-colors"
              >
                This Solved My Problem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateTicket;
export { CATEGORIES, PRIORITIES };