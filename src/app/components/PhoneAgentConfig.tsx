"use client";

import React, { useState, useEffect, useCallback } from 'react';

// --- Types ---

interface FlowStep {
  id: string;
  type: 'greeting' | 'question' | 'message';
  label: string;
  text: string;
  responseType?: 'free_text' | 'yes_no' | 'choice';
  choices?: string[];
}

interface FlowConfig {
  name: string;
  language: string;
  voice: string;
  instructions: string;
  steps: FlowStep[];
}

interface LegacyConfig {
  instructions: string;
  questions: string[];
  greeting: string;
}

interface PhoneAgentConfigProps {
  onClose: () => void;
}

// --- Helpers ---

function generateId(): string {
  return 'step_' + Math.random().toString(36).substring(2, 9);
}

function convertLegacyToFlow(legacy: LegacyConfig): FlowConfig {
  const steps: FlowStep[] = [];
  steps.push({
    id: 'greeting',
    type: 'greeting',
    label: 'Salutare',
    text: legacy.greeting || '',
  });
  legacy.questions.forEach((q, i) => {
    steps.push({
      id: `q${i + 1}`,
      type: 'question',
      label: `Intrebare ${i + 1}`,
      text: q,
      responseType: 'free_text',
    });
  });
  return {
    name: 'Script Apel',
    language: 'Romanian',
    voice: 'alloy',
    instructions: legacy.instructions,
    steps,
  };
}

function isLegacyFormat(config: any): config is LegacyConfig {
  return config && typeof config.instructions === 'string' &&
    Array.isArray(config.questions) &&
    typeof config.greeting === 'string' &&
    !Array.isArray(config.steps);
}

// --- Style config ---

const stepStyles: Record<string, {
  color: string;
  bgLight: string;
  border: string;
  badgeBg: string;
  badgeText: string;
  icon: string;
  label: string;
  circleBg: string;
  circleRing: string;
}> = {
  greeting: {
    color: '#16a34a',
    bgLight: 'bg-green-50',
    border: 'border-l-green-500',
    badgeBg: 'bg-green-100',
    badgeText: 'text-green-800',
    icon: '\u25B6', // ▶
    label: 'SALUTARE',
    circleBg: 'bg-green-500',
    circleRing: 'ring-green-200',
  },
  question: {
    color: '#2563eb',
    bgLight: 'bg-blue-50',
    border: 'border-l-blue-500',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-800',
    icon: '?',
    label: 'INTREBARE',
    circleBg: 'bg-blue-500',
    circleRing: 'ring-blue-200',
  },
  message: {
    color: '#d97706',
    bgLight: 'bg-amber-50',
    border: 'border-l-amber-500',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    icon: '\u25C6', // ◆
    label: 'MESAJ',
    circleBg: 'bg-amber-500',
    circleRing: 'ring-amber-200',
  },
};

const voiceOptions = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'sage', 'shimmer', 'verse'];

const responseTypeLabels: Record<string, string> = {
  free_text: 'Text liber',
  yes_no: 'Da / Nu',
  choice: 'Alegere multipla',
};

// --- Component ---

export default function PhoneAgentConfig({ onClose }: PhoneAgentConfigProps) {
  const [config, setConfig] = useState<FlowConfig>({
    name: 'Script Apel',
    language: 'Romanian',
    voice: 'alloy',
    instructions: '',
    steps: [
      { id: 'greeting', type: 'greeting', label: 'Salutare', text: '' },
    ],
  });

  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [addMenuAt, setAddMenuAt] = useState<number | null>(null);

  // Drag state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Load config
  useEffect(() => {
    fetch('/api/twilio/agent-config')
      .then(res => res.json())
      .then(data => {
        if (!data.config) return;
        if (isLegacyFormat(data.config)) {
          setConfig(convertLegacyToFlow(data.config));
        } else {
          setConfig(data.config as FlowConfig);
        }
      })
      .catch(err => console.error('Error loading config:', err));
  }, []);

  // --- Handlers ---

  const handleSave = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const response = await fetch('/api/twilio/agent-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config }),
      });
      const data = await response.json();
      if (response.ok) {
        setSaveStatus({ success: true, message: 'Salvat cu succes!' });
        setTimeout(() => setSaveStatus(null), 3000);
      } else {
        setSaveStatus({ success: false, message: data.message || data.error || 'Eroare la salvare' });
      }
    } catch (error: any) {
      setSaveStatus({ success: false, message: error.message || 'Eroare de retea' });
    } finally {
      setIsSaving(false);
    }
  };

  const updateStep = (id: string, updates: Partial<FlowStep>) => {
    setConfig(prev => ({
      ...prev,
      steps: prev.steps.map(s => s.id === id ? { ...s, ...updates } : s),
    }));
  };

  const addStep = (afterIndex: number, type: FlowStep['type']) => {
    const newStep: FlowStep = {
      id: generateId(),
      type,
      label: type === 'question' ? 'Intrebare noua' : 'Mesaj nou',
      text: '',
      ...(type === 'question' ? { responseType: 'free_text' as const } : {}),
    };
    setConfig(prev => {
      const steps = [...prev.steps];
      steps.splice(afterIndex + 1, 0, newStep);
      return { ...prev, steps };
    });
    setAddMenuAt(null);
    setExpandedStep(newStep.id);
  };

  const deleteStep = (id: string) => {
    setConfig(prev => ({
      ...prev,
      steps: prev.steps.filter(s => s.id !== id),
    }));
    if (expandedStep === id) setExpandedStep(null);
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (index <= 0 || targetIndex <= 0 || targetIndex < 0) return;
    setConfig(prev => {
      const steps = [...prev.steps];
      if (targetIndex >= steps.length) return prev;
      [steps[index], steps[targetIndex]] = [steps[targetIndex], steps[index]];
      return { ...prev, steps };
    });
  };

  // --- Drag & Drop ---

  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    if (index === 0) { e.preventDefault(); return; } // Can't drag greeting
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    // Make the drag image semi-transparent
    if (e.currentTarget instanceof HTMLElement) {
      e.dataTransfer.setDragImage(e.currentTarget, 0, 0);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (index === 0) return; // Can't drop at greeting position
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (dragIndex === null || dropIndex === 0 || dragIndex === 0) return;
    if (dragIndex === dropIndex) { setDragIndex(null); setDragOverIndex(null); return; }

    setConfig(prev => {
      const steps = [...prev.steps];
      const [dragged] = steps.splice(dragIndex, 1);
      steps.splice(dropIndex > dragIndex ? dropIndex - 1 : dropIndex, 0, dragged);
      return { ...prev, steps };
    });
    setDragIndex(null);
    setDragOverIndex(null);
  }, [dragIndex]);

  const handleDragEnd = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  // --- Render ---

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-50 rounded-xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="bg-white border-b px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Editor Flux Conversatie</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {config.name} &middot; {config.language} &middot; voce: {config.voice}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {saveStatus && (
              <span className={`text-sm px-3 py-1 rounded-full ${saveStatus.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {saveStatus.message}
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition-colors text-sm"
            >
              {isSaving ? 'Se salveaza...' : 'Salveaza'}
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800 text-xl transition-colors"
            >
              &times;
            </button>
          </div>
        </div>

        {/* ── Scrollable Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5">

          {/* Collapsible: Settings */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="w-full flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 mb-2 transition-colors"
          >
            <svg className={`w-3 h-3 transition-transform ${showSettings ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 8 8"><polygon points="0,0 8,4 0,8" /></svg>
            Setari Script
          </button>
          {showSettings && (
            <div className="mb-4 p-4 bg-white border border-gray-200 rounded-lg space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Nume</label>
                  <input
                    type="text"
                    value={config.name}
                    onChange={e => setConfig(p => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Limba</label>
                  <input
                    type="text"
                    value={config.language}
                    onChange={e => setConfig(p => ({ ...p, language: e.target.value }))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Voce</label>
                  <select
                    value={config.voice}
                    onChange={e => setConfig(p => ({ ...p, voice: e.target.value }))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {voiceOptions.map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Collapsible: Instructions */}
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="w-full flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 mb-2 transition-colors"
          >
            <svg className={`w-3 h-3 transition-transform ${showInstructions ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 8 8"><polygon points="0,0 8,4 0,8" /></svg>
            Instructiuni de baza
            {config.instructions && <span className="text-gray-400 font-normal ml-1">({config.instructions.length} caractere)</span>}
          </button>
          {showInstructions && (
            <div className="mb-4 p-4 bg-white border border-gray-200 rounded-lg">
              <textarea
                value={config.instructions}
                onChange={e => setConfig(p => ({ ...p, instructions: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-xs text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                rows={6}
                placeholder="Instructiuni pentru comportamentul AI-ului in apel..."
              />
            </div>
          )}

          {/* ════════ FLOW DIAGRAM ════════ */}
          <div className="mt-4 relative">

            {/* START terminal */}
            <div className="flex items-center gap-3 mb-0">
              <div className="w-10 flex justify-center">
                <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center shadow-md">
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 8 8"><polygon points="1,0 7,4 1,8" /></svg>
                </div>
              </div>
              <span className="text-xs font-bold text-gray-500 tracking-widest uppercase">Start</span>
            </div>

            {/* Connector line from START to first step */}
            <div className="flex">
              <div className="w-10 flex justify-center">
                <div className="w-0.5 h-5 bg-gray-300" />
              </div>
            </div>

            {/* ── Step cards ── */}
            {config.steps.map((step, index) => {
              const style = stepStyles[step.type];
              const isExpanded = expandedStep === step.id;
              const isGreeting = step.type === 'greeting';
              const isDragging = dragIndex === index;
              const isDragOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;

              return (
                <React.Fragment key={step.id}>
                  {/* Drop indicator line */}
                  {isDragOver && (
                    <div className="flex items-center mx-10 -my-1 relative z-20">
                      <div className="flex-1 h-0.5 bg-blue-500 rounded" />
                    </div>
                  )}

                  {/* Step row: circle + card */}
                  <div
                    className={`flex items-start gap-3 transition-opacity ${isDragging ? 'opacity-30' : ''}`}
                    draggable={!isGreeting}
                    onDragStart={e => handleDragStart(e, index)}
                    onDragOver={e => handleDragOver(e, index)}
                    onDrop={e => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                  >
                    {/* Circle on the line */}
                    <div className="w-10 flex justify-center flex-shrink-0 pt-3">
                      <div className={`w-8 h-8 rounded-full ${style.circleBg} ring-4 ${style.circleRing} flex items-center justify-center shadow-sm`}>
                        <span className="text-white text-xs font-bold">{index + 1}</span>
                      </div>
                    </div>

                    {/* Card */}
                    <div
                      className={`flex-1 border-l-4 ${style.border} bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer group ${isExpanded ? 'ring-2 ring-blue-300' : ''}`}
                      onClick={() => setExpandedStep(isExpanded ? null : step.id)}
                    >
                      {/* Card header */}
                      <div className="px-4 py-3 flex items-center gap-2">
                        {/* Drag handle */}
                        {!isGreeting && (
                          <span
                            className="text-gray-300 group-hover:text-gray-500 cursor-grab active:cursor-grabbing mr-1 select-none"
                            title="Trage pentru a reordona"
                          >
                            <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor">
                              <circle cx="2" cy="2" r="1.5"/><circle cx="8" cy="2" r="1.5"/>
                              <circle cx="2" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/>
                              <circle cx="2" cy="14" r="1.5"/><circle cx="8" cy="14" r="1.5"/>
                            </svg>
                          </span>
                        )}

                        {/* Type badge */}
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${style.badgeBg} ${style.badgeText}`}>
                          {style.label}
                        </span>

                        {/* Step label */}
                        <span className="font-medium text-sm text-gray-900">{step.label}</span>

                        {/* Response type indicator for questions */}
                        {step.type === 'question' && step.responseType && (
                          <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                            {responseTypeLabels[step.responseType] || step.responseType}
                          </span>
                        )}

                        {/* Spacer */}
                        <div className="flex-1" />

                        {/* Controls (visible on hover) */}
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                          {!isGreeting && index > 1 && (
                            <button onClick={() => moveStep(index, -1)} className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded" title="Muta sus">
                              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 11V3M7 3L3 7M7 3l4 4"/></svg>
                            </button>
                          )}
                          {!isGreeting && index < config.steps.length - 1 && (
                            <button onClick={() => moveStep(index, 1)} className="p-1 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded" title="Muta jos">
                              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 3v8M7 11l-4-4M7 11l4-4"/></svg>
                            </button>
                          )}
                          {!isGreeting && (
                            <button onClick={() => deleteStep(step.id)} className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded" title="Sterge pas">
                              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 4h10M5 4V2h4v2M5 6v5M9 6v5M3 4l1 8h6l1-8"/></svg>
                            </button>
                          )}
                        </div>

                        {/* Expand indicator */}
                        <svg className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 16 16">
                          <path d="M4 6l4 4 4-4" />
                        </svg>
                      </div>

                      {/* Text preview (when collapsed) */}
                      {!isExpanded && step.text && (
                        <div className="px-4 pb-3 -mt-1">
                          <p className="text-sm text-gray-500 italic truncate">&ldquo;{step.text}&rdquo;</p>
                        </div>
                      )}

                      {/* Expanded edit area */}
                      {isExpanded && (
                        <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-3" onClick={e => e.stopPropagation()}>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-gray-500 mb-1">Eticheta</label>
                              <input
                                type="text"
                                value={step.label}
                                onChange={e => updateStep(step.id, { label: e.target.value })}
                                className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            {!isGreeting && (
                              <div>
                                <label className="block text-xs font-semibold text-gray-500 mb-1">Tip pas</label>
                                <select
                                  value={step.type}
                                  onChange={e => {
                                    const t = e.target.value as FlowStep['type'];
                                    updateStep(step.id, {
                                      type: t,
                                      ...(t === 'question' && !step.responseType ? { responseType: 'free_text' } : {}),
                                    });
                                  }}
                                  className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                  <option value="question">Intrebare</option>
                                  <option value="message">Mesaj</option>
                                </select>
                              </div>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Text</label>
                            <textarea
                              value={step.text}
                              onChange={e => updateStep(step.id, { text: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                              rows={2}
                              placeholder={
                                step.type === 'greeting' ? 'Salutarea initiala pentru apelant...'
                                : step.type === 'question' ? 'Intrebarea de adresat apelantului...'
                                : 'Mesajul pe care agentul il va spune...'
                              }
                            />
                          </div>

                          {step.type === 'question' && (
                            <>
                              <div>
                                <label className="block text-xs font-semibold text-gray-500 mb-1">Tip raspuns asteptat</label>
                                <div className="flex gap-2">
                                  {(['free_text', 'yes_no', 'choice'] as const).map(rt => (
                                    <button
                                      key={rt}
                                      onClick={() => updateStep(step.id, { responseType: rt })}
                                      className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                                        step.responseType === rt
                                          ? 'bg-blue-600 text-white border-blue-600'
                                          : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                                      }`}
                                    >
                                      {responseTypeLabels[rt]}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {step.responseType === 'choice' && (
                                <div>
                                  <label className="block text-xs font-semibold text-gray-500 mb-1">Optiuni (cate una pe linie)</label>
                                  <textarea
                                    value={(step.choices || []).join('\n')}
                                    onChange={e => updateStep(step.id, { choices: e.target.value.split('\n').filter(c => c.trim()) })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                                    rows={3}
                                    placeholder={"Optiune 1\nOptiune 2\nOptiune 3"}
                                  />
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ── Connector + Add button ── */}
                  <div className="flex items-center">
                    <div className="w-10 flex justify-center flex-shrink-0">
                      <div className="w-0.5 h-10 bg-gray-300 relative">
                        {/* Arrow tick */}
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-0">
                          <svg width="8" height="6" viewBox="0 0 8 6" fill="#d1d5db"><polygon points="0,0 8,0 4,6" /></svg>
                        </div>
                      </div>
                    </div>
                    {/* Add button */}
                    <div className="relative -ml-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); setAddMenuAt(addMenuAt === index ? null : index); }}
                        className="w-6 h-6 rounded-full bg-white border-2 border-gray-300 hover:border-blue-500 hover:bg-blue-50 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors shadow-sm"
                        title="Adauga pas"
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
                          <rect x="4" y="1" width="2" height="8" rx="1" />
                          <rect x="1" y="4" width="8" height="2" rx="1" />
                        </svg>
                      </button>

                      {/* Add menu dropdown */}
                      {addMenuAt === index && (
                        <div className="absolute left-8 top-1/2 -translate-y-1/2 bg-white border border-gray-200 rounded-lg shadow-lg z-30 flex overflow-hidden">
                          <button
                            onClick={() => addStep(index, 'question')}
                            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-blue-50 text-gray-800 whitespace-nowrap transition-colors"
                          >
                            <span className={`w-3 h-3 rounded-full ${stepStyles.question.circleBg}`} />
                            Intrebare
                          </button>
                          <div className="w-px bg-gray-200" />
                          <button
                            onClick={() => addStep(index, 'message')}
                            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-amber-50 text-gray-800 whitespace-nowrap transition-colors"
                          >
                            <span className={`w-3 h-3 rounded-full ${stepStyles.message.circleBg}`} />
                            Mesaj
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}

            {/* END terminal */}
            <div className="flex items-center gap-3 mt-0">
              <div className="w-10 flex justify-center">
                <div className="w-8 h-8 rounded-md bg-gray-400 flex items-center justify-center shadow-sm">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="white"><rect x="1" y="1" width="8" height="8" rx="1" /></svg>
                </div>
              </div>
              <span className="text-xs font-bold text-gray-400 tracking-widest uppercase">Sfarsit conversatie</span>
            </div>

          </div>
        </div>

        {/* ── Footer ── */}
        <div className="bg-white border-t px-6 py-3 flex items-center justify-between flex-shrink-0">
          <div className="text-xs text-gray-400">
            {config.steps.length} {config.steps.length === 1 ? 'pas' : 'pasi'} &middot;
            {' '}{config.steps.filter(s => s.type === 'question').length} intrebari
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Inchide
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 transition-colors text-sm"
            >
              {isSaving ? 'Se salveaza...' : 'Salveaza'}
            </button>
          </div>
        </div>
      </div>

      {/* Click-away to close add menu */}
      {addMenuAt !== null && (
        <div className="fixed inset-0 z-20" onClick={() => setAddMenuAt(null)} />
      )}
    </div>
  );
}
