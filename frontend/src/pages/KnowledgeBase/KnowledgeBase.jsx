import React, { useState, useEffect } from 'react';
import {
  BookOpenIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  CheckCircleIcon,
  TagIcon,
  SparklesIcon,
  DocumentTextIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { ticketService } from '../../services/ticketService';
import { useNotification } from '../../context/NotificationContext';

const KNOWLEDGE_ARTICLES = [
  {
    id: 'KB-101',
    title: 'Microsoft Teams Screen Share Crash & Unresponsive Troubleshooting',
    category: 'Software',
    solution: 'Clear GPU hardware acceleration in Teams settings, clear %appdata%\\Microsoft\\Teams cache directory, and restart Microsoft Teams process.',
    steps: [
      'Quit Microsoft Teams completely from system tray.',
      'Delete contents of %appdata%\\Microsoft\\Teams\\Cache.',
      'Launch Teams -> Settings -> General -> Check "Disable GPU hardware acceleration".',
      'Restart Teams.'
    ],
    verifiedBy: 'Software Support (Human Engineer)',
    confidence: '95%',
    usageCount: 42,
    updatedAt: '2026-08-01'
  },
  {
    id: 'KB-102',
    title: 'GlobalProtect / AnyConnect Corporate VPN Connection Failure',
    category: 'Network',
    solution: 'Reinstall corporate CA root certificates and reset Windows Socket network stack via netsh winsock reset.',
    steps: [
      'Open Command Prompt as Administrator.',
      'Run `netsh winsock reset` and `netsh int ip reset`.',
      'Reboot Windows OS.',
      'Re-authenticate via GlobalProtect Portal.'
    ],
    verifiedBy: 'Network Support (Human Engineer)',
    confidence: '98%',
    usageCount: 67,
    updatedAt: '2026-08-03'
  },
  {
    id: 'KB-103',
    title: 'Outlook Desktop Client Search Not Returning Recent Emails',
    category: 'Email',
    solution: 'Rebuild Windows Search Indexing Options for Microsoft Outlook data files (.pst / .ost).',
    steps: [
      'Open Control Panel -> Indexing Options.',
      'Click Advanced -> Rebuild Index.',
      'Restart Microsoft Outlook.'
    ],
    verifiedBy: 'Email Support (Human Engineer)',
    confidence: '92%',
    usageCount: 31,
    updatedAt: '2026-08-05'
  },
  {
    id: 'KB-104',
    title: 'Monitors / Docking Station DisplayPort Signal Lost After Sleep',
    category: 'Hardware',
    solution: 'Power cycle DisplayLink docking station hub and update Thunderbolt firmware drivers.',
    steps: [
      'Unplug dock power supply for 30 seconds.',
      'Reconnect DisplayPort cable directly to dock.',
      'Update Intel Thunderbolt 4 Firmware driver via Device Manager.'
    ],
    verifiedBy: 'Hardware Support (Human Engineer)',
    confidence: '90%',
    usageCount: 25,
    updatedAt: '2026-08-08'
  }
];

const KnowledgeBase = () => {
  const { showNotification } = useNotification();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [articles, setArticles] = useState(KNOWLEDGE_ARTICLES);

  const categories = ['All', 'Software', 'Network', 'Email', 'Hardware', 'Security'];

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          article.solution.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          article.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || article.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <BookOpenIcon className="w-8 h-8 text-cyan-400" />
            Support Knowledge Base
          </h1>
          <p className="text-white/50 text-sm mt-1">
            Browse verified IT resolution articles, diagnostic steps, and vector search embeddings.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 mb-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              placeholder="Search by keywords, issue description, or KB ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-white/10">
          <span className="text-xs text-white/40 font-medium mr-2">Categories:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white border border-white/5'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredArticles.map((article) => (
          <div
            key={article.id}
            onClick={() => setSelectedArticle(article)}
            className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-lg shadow-black/20"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/20">
                  {article.id}
                </span>
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircleIcon className="w-3.5 h-3.5" />
                  {article.confidence} match confidence
                </span>
              </div>

              <h3 className="text-base font-semibold text-white group-hover:text-cyan-300 transition-colors mb-2">
                {article.title}
              </h3>

              <p className="text-xs text-white/60 line-clamp-3 leading-relaxed mb-4">
                {article.solution}
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/40">
              <span className="flex items-center gap-1">
                <TagIcon className="w-3.5 h-3.5 text-white/30" />
                {article.category}
              </span>
              <span>Verified by {article.verifiedBy}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Article Details Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#111827] border border-cyan-500/30 rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-mono text-cyan-400 font-bold">{selectedArticle.id}</span>
                <h2 className="text-xl font-bold text-white mt-1">{selectedArticle.title}</h2>
              </div>
              <button
                onClick={() => setSelectedArticle(null)}
                className="text-white/40 hover:text-white text-lg p-2"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-1">Recommended Solution</h4>
                <p className="text-sm text-white/80 leading-relaxed bg-white/5 p-3.5 rounded-xl border border-white/10">
                  {selectedArticle.solution}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-2">Diagnostic & Resolution Steps</h4>
                <ol className="space-y-2 text-xs text-white/70 list-decimal list-inside bg-white/5 p-4 rounded-xl border border-white/10">
                  {selectedArticle.steps.map((step, i) => (
                    <li key={i} className="leading-relaxed">{step}</li>
                  ))}
                </ol>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-white/40">
                <span>Source: {selectedArticle.verifiedBy}</span>
                <span>Last updated: {selectedArticle.updatedAt}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-right">
              <button
                onClick={() => setSelectedArticle(null)}
                className="px-5 py-2 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-semibold hover:bg-cyan-500/30 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KnowledgeBase;
