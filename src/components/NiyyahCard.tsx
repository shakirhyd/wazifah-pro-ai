import React, { useState } from 'react';
import { Wazifah, WazifahStretchInfo } from '../types/wazifah';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Sparkles, BookMarked, Languages, Flame, Target, CheckCircle2 } from 'lucide-react';

interface NiyyahCardProps {
  wazifah: Wazifah;
  activeStepIndex: number;
  onSelectStep: (index: number) => void;
  onOpenSelector: () => void;
  stretchInfo?: WazifahStretchInfo;
  onUpdateStretchGoal?: (goalDays: number) => void;
  onUpdateStreakOffset?: (offsetDays: number) => void;
}

export const NiyyahCard: React.FC<NiyyahCardProps> = ({
  wazifah,
  activeStepIndex,
  onSelectStep,
  onOpenSelector,
  stretchInfo,
  onUpdateStretchGoal,
  onUpdateStreakOffset,
}) => {
  const [isGuidanceExpanded, setIsGuidanceExpanded] = useState(false);
  const [isDhikrTextExpanded, setIsDhikrTextExpanded] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(false);

  const steps = wazifah.steps && wazifah.steps.length > 0 ? wazifah.steps : [];
  const currentStep = steps[activeStepIndex] || steps[0] || {
    dhikrTitle: wazifah.title,
    targetCount: 33,
  };

  const isMultiStep = steps.length > 1;

  const handlePrevStep = () => {
    const prevIndex = activeStepIndex > 0 ? activeStepIndex - 1 : steps.length - 1;
    onSelectStep(prevIndex);
  };

  const handleNextStep = () => {
    const nextIndex = (activeStepIndex + 1) % steps.length;
    onSelectStep(nextIndex);
  };

  const goalDays = stretchInfo?.stretchGoalDays || wazifah.stretchGoalDays || 40;
  const currentStreak = stretchInfo?.currentStreak ?? 0;
  const progressPercent = Math.min(100, Math.round((currentStreak / goalDays) * 100));
  const isGoalAchieved = currentStreak >= goalDays;

  return (
    <div className="w-full bg-slate-800/60 backdrop-blur-sm border border-slate-700/60 rounded-2xl p-3 sm:p-4 shadow-xl transition-all">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-700/50">
        <button
          onClick={onOpenSelector}
          className="flex items-center gap-2 group text-left transition-colors hover:text-amber-300 min-w-0"
        >
          <BookMarked className="w-4 h-4 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
          <div className="truncate">
            <h2 className="text-base font-bold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
              {wazifah.title}
            </h2>
            <span className="text-[11px] text-amber-400/80 font-medium block truncate">
              Category: {wazifah.category} {isMultiStep ? `• ${steps.length} Dhikrs` : `• Target: ${currentStep.targetCount}`}
            </span>
          </div>
        </button>

        <button
          onClick={onOpenSelector}
          className="text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-1 rounded-lg transition-all font-medium whitespace-nowrap shrink-0"
        >
          Change Routine
        </button>
      </div>

      {/* Routine-Specific Stretch Tracker Bar */}
      {stretchInfo && (
        <div className="mt-2.5 p-2.5 bg-slate-900/80 border border-amber-500/20 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/20 text-amber-400">
                <Flame className="w-3.5 h-3.5 fill-amber-400/30" />
              </span>
              <span className="font-bold text-slate-200">
                {currentStreak === 0 ? (
                  <>
                    <span className="text-emerald-400 font-bold">New Routine</span>{' '}
                    <span className="text-slate-400 font-normal">• Ready for Day 1 of {goalDays}</span>
                  </>
                ) : (
                  <>
                    Day {currentStreak} <span className="text-slate-400 font-normal">of</span> {goalDays}-Day Stretch
                  </>
                )}
              </span>
              {isGoalAchieved ? (
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm shadow-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>
                    {currentStreak > goalDays
                      ? `Goal Reached (+${currentStreak - goalDays} Buffer Days)`
                      : 'Goal Achieved!'}
                  </span>
                </span>
              ) : currentStreak === 0 ? (
                <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                  Starting Today
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-amber-400/90 bg-amber-500/10 px-1.5 py-0.5 rounded">
                  {goalDays - currentStreak}d remaining
                </span>
              )}
            </div>

            <button
              onClick={() => setIsEditingGoal(!isEditingGoal)}
              className="text-[11px] text-slate-400 hover:text-amber-300 transition-colors underline decoration-slate-600 underline-offset-2 flex items-center gap-1 shrink-0"
              title="Change stretch goal days or sync"
            >
              <Target className="w-3 h-3 text-amber-400/80" />
              <span>{isEditingGoal ? 'Close' : 'Goal: ' + goalDays + 'd'}</span>
            </button>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden p-0.5 border border-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isGoalAchieved
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-300 shadow-sm shadow-emerald-500/40'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Subtext info */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5">
            <span>
              {stretchInfo.firstActiveDate
                ? `Started: ${stretchInfo.firstActiveDate}`
                : currentStreak > 0
                ? `Active Streak: ${currentStreak} days`
                : 'Starting Today (Day 0)'}
            </span>
            <span>
              {stretchInfo.totalDaysActive} Total Active Days • {progressPercent}% Progress
            </span>
          </div>

          {/* Goal Selector Selector Drawer */}
          {isEditingGoal && onUpdateStretchGoal && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] text-slate-400 font-medium">Set stretch goal:</span>
                {[7, 21, 40, 42, 45, 60, 90, 100].map(days => (
                  <button
                    key={days}
                    onClick={() => {
                      onUpdateStretchGoal(days);
                      setIsEditingGoal(false);
                    }}
                    className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors ${
                      goalDays === days
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {days}d {days === 40 ? '(Chilla)' : days === 42 ? '(40+2 buffer)' : ''}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 italic">
                The routine will never stop after 40 days — you can continue reading as long as you like, and your buffer days are counted seamlessly.
              </p>

              {onUpdateStreakOffset && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] text-slate-400 font-medium">Calibrate Day Count:</span>
                    <button
                      onClick={() => {
                        onUpdateStreakOffset(0);
                        setIsEditingGoal(false);
                      }}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-0.5 rounded transition-all"
                      title="Start fresh at Day 0 (Day 1 upon reciting today)"
                    >
                      Start Fresh (Day 0)
                    </button>
                    <button
                      onClick={() => {
                        onUpdateStreakOffset(40);
                        setIsEditingGoal(false);
                      }}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-0.5 rounded transition-all"
                    >
                      Set to Day 40
                    </button>
                    <button
                      onClick={() => {
                        onUpdateStreakOffset(42);
                        setIsEditingGoal(false);
                      }}
                      className="text-[10px] bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-bold transition-all"
                      title="Set streak to Day 42"
                    >
                      Set to Day 42 (40+2 buffer)
                    </button>
                  </div>
                  <span className="text-[9.5px] text-slate-500 block">
                    Each routine has its own separate tracker. Your prior routine (Ayat ul Kursi &amp; Surah Al-Mu&apos;minoon) is preserved at 42 days, while this routine starts fresh today.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dhikr Step Selector with Left / Right Arrows */}
      <div className="flex items-center justify-between bg-slate-900/70 p-2 rounded-xl border border-slate-700/50 my-2">
        {isMultiStep ? (
          <button
            onClick={handlePrevStep}
            className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Previous Dhikr"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-8" />
        )}

        <button
          onClick={() => onSelectStep(activeStepIndex)}
          className="flex flex-col items-center text-center cursor-pointer hover:opacity-90 transition-opacity px-2 min-w-0"
          title="Click to activate counter for this Dhikr"
        >
          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
            Dhikr {activeStepIndex + 1} of {steps.length}
          </span>
          <span className="text-sm font-bold text-slate-100 truncate max-w-[220px]">
            {currentStep.dhikrTitle} <span className="text-amber-300/90 font-mono text-xs">({currentStep.targetCount})</span>
          </span>
        </button>

        {isMultiStep ? (
          <button
            onClick={handleNextStep}
            className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Next Dhikr"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-8" />
        )}
      </div>

      {/* Collapsible Arabic Text, Transliteration & Translation */}
      {(currentStep.arabicText || currentStep.transliteration || currentStep.translation) && (
        <div className="border-t border-slate-700/40 pt-1">
          <button
            onClick={() => setIsDhikrTextExpanded(!isDhikrTextExpanded)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-amber-300 transition-colors py-1.5 px-1"
          >
            <span className="flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-amber-400" />
              <span>Arabic Text & Translation</span>
            </span>
            {isDhikrTextExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {isDhikrTextExpanded && (
            <div className="mt-1 space-y-2 bg-slate-900/60 p-3 rounded-xl border border-slate-700/50 text-center animate-fadeIn">
              {currentStep.arabicText && (
                <p className="text-2xl sm:text-3xl font-serif text-amber-200 tracking-wide leading-relaxed font-semibold">
                  {currentStep.arabicText}
                </p>
              )}
              {currentStep.transliteration && (
                <p className="text-xs font-medium text-slate-300 italic border-t border-slate-800/80 pt-2">
                  "{currentStep.transliteration}"
                </p>
              )}
              {currentStep.translation && (
                <p className="text-xs text-slate-400">
                  {currentStep.translation}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Expandable Benefits & Intention */}
      {(currentStep.benefits || currentStep.niyyah || wazifah.description) && (
        <div className="pt-1 border-t border-slate-700/40">
          <button
            onClick={() => setIsGuidanceExpanded(!isGuidanceExpanded)}
            className="w-full flex items-center justify-between text-xs font-semibold text-amber-400/90 hover:text-amber-300 transition-colors py-1.5 px-1"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Virtues, Niyyah & Step Guidance</span>
            </span>
            {isGuidanceExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {isGuidanceExpanded && (
            <div className="mt-1 text-xs text-slate-300 bg-slate-900/50 p-3 rounded-xl border border-slate-700/50 space-y-2 animate-fadeIn">
              {wazifah.description && (
                <div>
                  <span className="font-semibold text-amber-300">Routine Description: </span>
                  <span className="text-slate-300">{wazifah.description}</span>
                </div>
              )}
              {currentStep.niyyah && (
                <div>
                  <span className="font-semibold text-amber-300">Niyyah (Intention): </span>
                  <span className="text-slate-300">{currentStep.niyyah}</span>
                </div>
              )}
              {currentStep.benefits && (
                <div>
                  <span className="font-semibold text-amber-300">Virtue / Benefit: </span>
                  <span className="text-slate-300">{currentStep.benefits}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
