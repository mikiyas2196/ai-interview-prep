'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { PreparationPlan } from '@/types';
import { Calendar, CheckCircle2, Circle, RefreshCw, Sparkles, Target } from 'lucide-react';

export const PreparationPlanWidget: React.FC = () => {
  const [plan, setPlan] = useState<PreparationPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchPlan();
  }, []);

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const res = await api.get('/plans/current');
      setPlan(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePlan = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/plans/generate');
      setPlan(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleItem = async (itemId: number) => {
    try {
      await api.put(`/plans/items/${itemId}/toggle`);
      setPlan((prev) => {
        if (!prev || !prev.items) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === itemId ? { ...item, is_completed: !item.is_completed } : item
          ),
        };
      });
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl flex justify-center py-10">
        <div className="w-6 h-6 border-2 border-[#F45B3D] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const completedCount = plan?.items?.filter((i) => i.is_completed).length || 0;
  const totalCount = plan?.items?.length || 7;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="bg-white border border-[#EEE9E7] p-6 rounded-2xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-[#FFF0EA] text-[#F45B3D] rounded-xl border border-[#FFE8D5]">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[#202024] text-base">{plan?.title || 'Personalized 7-Day Prep Plan'}</h3>
            <p className="text-xs text-[#514D4D]">{completedCount} of {totalCount} daily modules completed ({progressPercent}%)</p>
          </div>
        </div>

        <button
          onClick={handleGeneratePlan}
          disabled={generating}
          className="bg-[#FFE8D5] hover:bg-[#FBEFEB] text-[#202024] border border-[#EEE9E7] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
          <span>{generating ? 'Generating...' : 'Regenerate Plan'}</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#FFF9F5] h-2 rounded-full overflow-hidden border border-[#EEE9E7]">
        <div
          className="bg-[#F45B3D] h-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Days Schedule */}
      <div className="space-y-2 pt-2">
        {plan?.items?.map((item) => (
          <div
            key={item.id}
            onClick={() => handleToggleItem(item.id)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between ${
              item.is_completed
                ? 'bg-[#FFF9F5] border-[#EEE9E7] opacity-70'
                : 'bg-[#FFF9F5] border-[#EEE9E7] hover:border-[#EEE9E7]'
            }`}
          >
            <div className="flex items-start space-x-3">
              <button className="mt-0.5 text-[#514D4D]">
                {item.is_completed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                ) : (
                  <Circle className="w-4 h-4 text-[#777477] hover:text-[#F45B3D]" />
                )}
              </button>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-[#FFE8D5] px-2 py-0.5 rounded text-[#D9432A]">
                    Day {item.day_number}
                  </span>
                  <span className={`text-xs font-semibold ${item.is_completed ? 'line-through text-[#777477]' : 'text-[#202024]'}`}>
                    {item.title}
                  </span>
                </div>
                <p className="text-[11px] text-[#514D4D] mt-1 leading-relaxed">{item.description}</p>
              </div>
            </div>

            <span className="text-[10px] text-[#777477] font-mono hidden sm:block shrink-0">
              {item.focus_area}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
