'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { api } from '@/services/api';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Sparkles,
  Layers,
  Save
} from 'lucide-react';

interface Story {
  id: number;
  title: string;
  situation?: string;
  task?: string;
  action?: string;
  result?: string;
  lessons_learned?: string;
  technologies?: string[];
  tags?: string[];
}

export default function StoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [situation, setSituation] = useState('');
  const [task, setTask] = useState('');
  const [action, setAction] = useState('');
  const [result, setResult] = useState('');
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/stories');
      setStories(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    setSaving(true);
    try {
      await api.post('/stories', {
        title,
        situation,
        task,
        action,
        result,
        tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      });

      setTitle('');
      setSituation('');
      setTask('');
      setAction('');
      setResult('');
      setTags('');
      setShowAddModal(false);
      await fetchStories();
      setMessage('Project story created & added to Story Bank!');
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStory = async (id: number) => {
    try {
      await api.delete(`/stories/${id}`);
      await fetchStories();
      setMessage('Story deleted.');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 min-w-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202024] flex items-center gap-2">
              <BookOpen className="w-5 sm:w-6 h-5 sm:h-6 text-[#F45B3D] shrink-0" /> Candidate Interview Story Bank
            </h1>
            <p className="text-xs text-[#514D4D] mt-1">
              Build a reusable library of STAR project stories (Situation, Task, Action, Result). The AI will recommend your stories during live mock interviews!
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#F45B3D] hover:bg-[#D9432A] text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-[0_4px_20px_rgba(244,91,61,0.12)] self-start sm:self-auto shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" /> Add Project Story
          </button>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-[#DDF3E5]/70 border border-[#86EFAC] text-[#15803D] text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}

        {/* Stories List */}
        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-8 h-8 border-4 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : stories.length === 0 ? (
          <div className="bg-white border border-[#EEE9E7] rounded-2xl p-12 text-center space-y-4">
            <div className="inline-flex bg-[#FFE8D5] p-4 rounded-2xl text-[#514D4D]">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#202024]">Your Story Bank is Empty</h3>
            <p className="text-xs text-[#514D4D] max-w-md mx-auto">
              Record key engineering challenges and achievements in STAR format so the AI coach can recommend them during interview practice.
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-[#F45B3D] hover:bg-[#D9432A] text-white font-medium px-4 py-2 rounded-xl text-xs transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create First STAR Story
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stories.map((story) => (
              <div
                key={story.id}
                className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <h3 className="font-bold text-[#202024] text-base">{story.title}</h3>
                    <button
                      onClick={() => handleDeleteStory(story.id)}
                      className="p-1.5 text-[#777477] hover:text-[#BE123C] hover:bg-[#FFE8D5] rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2 text-xs">
                    {story.situation && (
                      <div className="bg-[#FFF9F5] p-3 rounded-xl border border-[#EEE9E7]">
                        <span className="font-bold text-[#F45B3D] uppercase tracking-wider block mb-0.5 text-[10px]">Situation & Task</span>
                        <p className="text-[#514D4D] leading-relaxed">{story.situation} {story.task}</p>
                      </div>
                    )}

                    {story.action && (
                      <div className="bg-[#FFF9F5] p-3 rounded-xl border border-[#EEE9E7]">
                        <span className="font-bold text-[#15803D] uppercase tracking-wider block mb-0.5 text-[10px]">Action Taken</span>
                        <p className="text-[#514D4D] leading-relaxed">{story.action}</p>
                      </div>
                    )}

                    {story.result && (
                      <div className="bg-[#FFF9F5] p-3 rounded-xl border border-[#EEE9E7]">
                        <span className="font-bold text-[#C2410C] uppercase tracking-wider block mb-0.5 text-[10px]">Quantifiable Result</span>
                        <p className="text-[#514D4D] leading-relaxed">{story.result}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-1.5">
                  {story.tags?.map((t, i) => (
                    <span key={i} className="bg-[#FFE8D5] text-[#514D4D] text-[11px] px-2.5 py-0.5 rounded-lg border border-[#EEE9E7]">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Story Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-[#FFF9F5]/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl w-full max-w-xl space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-[#202024] text-lg flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#F45B3D]" /> Add STAR Project Story
                </h3>
                <button onClick={() => setShowAddModal(false)} className="text-[#514D4D]">✕</button>
              </div>

              <form onSubmit={handleCreateStory} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#514D4D] font-semibold mb-1">Story Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lab Reservation System Bottleneck Optimization"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#202024] focus:outline-none focus:border-[#F45B3D]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#514D4D] font-semibold mb-1">Situation (Context)</label>
                    <textarea
                      rows={2}
                      placeholder="What was the situation or challenge?"
                      value={situation}
                      onChange={(e) => setSituation(e.target.value)}
                      className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#202024]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#514D4D] font-semibold mb-1">Task (Responsibility)</label>
                    <textarea
                      rows={2}
                      placeholder="What was your specific responsibility?"
                      value={task}
                      onChange={(e) => setTask(e.target.value)}
                      className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#202024]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[#514D4D] font-semibold mb-1">Action (What you did)</label>
                  <textarea
                    rows={3}
                    placeholder="Specific technical actions, tools, architectural decisions..."
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#202024]"
                  />
                </div>

                <div>
                  <label className="block text-[#514D4D] font-semibold mb-1">Result (Quantifiable Outcome)</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Reduced response latency by 45% and eliminated 100% of double bookings."
                    value={result}
                    onChange={(e) => setResult(e.target.value)}
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#202024]"
                  />
                </div>

                <div>
                  <label className="block text-[#514D4D] font-semibold mb-1">Tags (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Laravel, Database Optimization, Problem Solving"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full bg-[#FFF9F5] border border-[#EEE9E7] rounded-xl p-2.5 text-[#202024]"
                  />
                </div>

                <div className="flex justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 text-[#514D4D] hover:bg-[#FFE8D5] rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-[#F45B3D] hover:bg-[#D9432A] text-white px-5 py-2 rounded-xl font-semibold flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save to Story Bank</span>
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
