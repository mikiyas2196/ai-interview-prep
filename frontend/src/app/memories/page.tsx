'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { api } from '@/services/api';
import { CandidateMemory } from '@/types';
import {
  Brain,
  Trash2,
  Edit2,
  Save,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

export default function MemoriesPage() {
  const [memories, setMemories] = useState<CandidateMemory[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Edit Memory Modal State
  const [editingMemory, setEditingMemory] = useState<CandidateMemory | null>(null);
  const [editDesc, setEditDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/memories');
      setMemories(res.data.data);
      setSummary(res.data.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMemory) return;
    setSaving(true);
    try {
      await api.put(`/memories/${editingMemory.id}`, {
        description: editDesc,
        sentiment: editingMemory.sentiment,
      });
      setEditingMemory(null);
      await fetchMemories();
      setMessage('Memory description updated successfully.');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMemory = async (id: number) => {
    try {
      await api.delete(`/memories/${id}`);
      await fetchMemories();
      setMessage('Memory deleted.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('Are you sure you want to clear all stored interview memories? This cannot be undone.')) return;
    try {
      await api.post('/memories/clear');
      await fetchMemories();
      setMessage('All interview memories cleared.');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl min-w-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202024] flex items-center gap-2">
              <Brain className="w-5 sm:w-6 h-5 sm:h-6 text-[#F45B3D] shrink-0" /> Candidate AI Memory Privacy & Controls
            </h1>
            <p className="text-xs text-[#514D4D] mt-1">
              You are in full control of what the AI coach remembers about your performance, strengths, and weak areas.
            </p>
          </div>

          <button
            onClick={handleClearAll}
            className="bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#BE123C] border border-[#FECDD3] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" /> Clear All Memories
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-[#DDF3E5]/70 border border-[#86EFAC] text-[#15803D] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}

        {/* AI Memory Insights Breakdown Card */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#EEE9E7] p-5 rounded-2xl space-y-2">
              <div className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Identified Candidate Strengths ({summary.strengths?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {summary.strengths?.map((s: string, i: number) => (
                  <span key={i} className="bg-[#DDF3E5]/70 text-[#15803D] border border-[#86EFAC] text-xs px-2.5 py-1 rounded-lg">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#EEE9E7] p-5 rounded-2xl space-y-2">
              <div className="text-xs font-semibold text-[#C2410C] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Targeted Practice Weaknesses ({summary.weaknesses?.length || 0})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {summary.weaknesses?.map((w: string, i: number) => (
                  <span key={i} className="bg-[#FFF0EA] text-[#C2410C] border border-[#FED7AA] text-xs px-2.5 py-1 rounded-lg">
                    {w}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Stored Memories List */}
        <div className="bg-white border border-[#EEE9E7] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-[#202024] text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#F45B3D]" /> Active Candidate Memory Entries ({memories.length})
            </h3>
            <button onClick={fetchMemories} className="text-[#514D4D] hover:text-[#202024] p-1">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="py-10 flex justify-center">
              <div className="w-6 h-6 border-2 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : memories.length === 0 ? (
            <div className="text-center py-10 text-[#777477] text-xs space-y-2">
              <Brain className="w-8 h-8 mx-auto opacity-40 text-[#514D4D]" />
              <p>No candidate memories stored yet. Complete mock interviews to start extracting memory insights.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {memories.map((mem) => (
                <div
                  key={mem.id}
                  className="bg-[#FFF9F5] border border-[#EEE9E7] p-4 rounded-xl flex items-start justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        mem.sentiment === 'strength'
                          ? 'bg-[#DDF3E5]/70 text-[#15803D] border border-[#86EFAC]'
                          : 'bg-[#FFF0EA] text-[#C2410C] border border-[#FED7AA]'
                      }`}>
                        {mem.sentiment}
                      </span>
                      <span className="font-bold text-[#202024]">{mem.topic}</span>
                      <span className="text-[#777477] text-[10px]">Confidence: {Math.round(mem.confidence * 100)}%</span>
                    </div>
                    <p className="text-[#514D4D] leading-relaxed">{mem.description}</p>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => {
                        setEditingMemory(mem);
                        setEditDesc(mem.description);
                      }}
                      className="p-1.5 text-[#777477] hover:text-[#202024] hover:bg-[#FFE8D5] rounded-lg"
                      title="Edit Memory Description"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteMemory(mem.id)}
                      className="p-1.5 text-[#777477] hover:text-[#BE123C] hover:bg-[#FFE8D5] rounded-lg"
                      title="Delete Memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Edit Memory Modal */}
        {editingMemory && (
          <div className="fixed inset-0 bg-[#FFF9F5]/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl w-full max-w-md space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-[#202024] text-base">Edit Memory Entry</h3>
                <button onClick={() => setEditingMemory(null)} className="text-[#514D4D]">✕</button>
              </div>

              <form onSubmit={handleUpdateMemory} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#514D4D] font-semibold mb-1">Topic</label>
                  <input
                    type="text"
                    disabled
                    value={editingMemory.topic}
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#514D4D]"
                  />
                </div>

                <div>
                  <label className="block text-[#514D4D] font-semibold mb-1">Description</label>
                  <textarea
                    rows={4}
                    required
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-3 text-[#202024] focus:outline-none focus:border-[#F45B3D]"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setEditingMemory(null)}
                    className="px-3 py-2 text-[#514D4D] hover:bg-[#FFE8D5] rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-[#F45B3D] hover:bg-[#D9432A] text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
