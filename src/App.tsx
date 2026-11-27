import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Subtitles,
  Tag,
  Trash2,
  Video,
  Volume2,
  VolumeX
} from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './canvas/drawingPrimitives';
import { renderFrame, SandboxState } from './canvas/sceneRenderer';
import { CHAPTERS } from './data/chapters';
import { useCanvasRecorder } from './hooks/useCanvasRecorder';
import { useSpeechNarration } from './hooks/useSpeechNarration';

type AppMode = 'lesson' | 'sandbox';
type SpeedOption = 0.5 | 1 | 1.5;

const INITIAL_MATERIAS = ['HTML', 'CSS', 'JavaScript', 'React'];
const PRESET_TOPICS = ['Node.js', 'TypeScript', 'SQL', 'Git'];
const MAX_SANDBOX_ITEMS = 6;

function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [mode, setMode] = useState<AppMode>('lesson');
  const [chapterIndex, setChapterIndex] = useState<number>(0);
  const [chapterProgress, setChapterProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedOption>(1);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [autoRecordCycle, setAutoRecordCycle] = useState<boolean>(false);

  // Interactive Estante & RAM Sandbox state
  const [sandboxItems, setSandboxItems] = useState<string[]>(INITIAL_MATERIAS);
  const [newItemInput, setNewItemInput] = useState<string>('');
  const [inspectedIndex, setInspectedIndex] = useState<number | null>(0);
  const [lastActionLabel, setLastActionLabel] = useState<string>(
    'materias[0] === "HTML"  |  materias.length === 4'
  );
  const [lastActionType, setLastActionType] = useState<
    'push' | 'pop' | 'inspect' | 'reset' | null
  >('inspect');
  const [poppedValue, setPoppedValue] = useState<string | undefined>(undefined);

  // Refs for smooth 60 FPS animation loop without re-binding RAF
  const stateRef = useRef({
    mode,
    chapterIndex,
    chapterProgress,
    isPlaying,
    speed,
    showLabels,
    showSubtitles,
    autoRecordCycle
  });
  stateRef.current = {
    mode,
    chapterIndex,
    chapterProgress,
    isPlaying,
    speed,
    showLabels,
    showSubtitles,
    autoRecordCycle
  };

  const sandboxAnimRef = useRef<{
    items: string[];
    inspectedIndex: number | null;
    lastActionLabel: string;
    lastActionType: 'push' | 'pop' | 'inspect' | 'reset' | null;
    poppedValue?: string;
    actionStartMs: number;
  }>({
    items: sandboxItems,
    inspectedIndex,
    lastActionLabel,
    lastActionType,
    poppedValue,
    actionStartMs: performance.now()
  });

  useEffect(() => {
    sandboxAnimRef.current = {
      items: sandboxItems,
      inspectedIndex,
      lastActionLabel,
      lastActionType,
      poppedValue,
      actionStartMs: performance.now()
    };
  }, [sandboxItems, inspectedIndex, lastActionLabel, lastActionType, poppedValue]);

  const speech = useSpeechNarration();
  const recorder = useCanvasRecorder();

  const currentChapter = CHAPTERS[chapterIndex] ?? CHAPTERS[0];

  // Trigger speech narration when chapter changes during playback or explicit chapter selection
  const triggerChapterSpeech = useCallback(
    (idx: number, currentSpeed: number) => {
      const ch = CHAPTERS[idx];
      if (ch && speech.voiceEnabled) {
        speech.speak(ch.narrationText, currentSpeed);
      }
    },
    [speech]
  );

  // Sync voice stop when pausing or switching to sandbox
  useEffect(() => {
    if (!isPlaying || mode !== 'lesson') {
      speech.stop();
    }
  }, [isPlaying, mode, speech]);

  // Keep canvas crisp with devicePixelRatio while maintaining 1280x720 logical coordinates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
  }, []);

  // Main 60 FPS requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const s = stateRef.current;
      let nextProgress = s.chapterProgress;
      let nextChapter = s.chapterIndex;

      if (s.mode === 'lesson' && s.isPlaying) {
        const chapter = CHAPTERS[s.chapterIndex] ?? CHAPTERS[0];
        nextProgress += (dt * s.speed) / chapter.durationSec;

        if (nextProgress >= 1) {
          if (s.chapterIndex < CHAPTERS.length - 1) {
            nextChapter = s.chapterIndex + 1;
            nextProgress = 0;
            setChapterIndex(nextChapter);
            setChapterProgress(0);
            triggerChapterSpeech(nextChapter, s.speed);
          } else {
            nextProgress = 1;
            setChapterProgress(1);
            setIsPlaying(false);
            if (s.autoRecordCycle) {
              setAutoRecordCycle(false);
              window.setTimeout(() => {
                recorder.stopRecording();
              }, 450);
            }
          }
        } else {
          setChapterProgress(nextProgress);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = canvas.width / CANVAS_WIDTH;
          ctx.save();
          ctx.scale(dpr, dpr);

          const sb = sandboxAnimRef.current;
          const actionElapsed = (now - sb.actionStartMs) / 480;
          const sandboxState: SandboxState = {
            items: sb.items,
            inspectedIndex: sb.inspectedIndex,
            lastActionLabel: sb.lastActionLabel,
            actionProgress: Math.max(0, Math.min(1, actionElapsed)),
            lastActionType: sb.lastActionType,
            poppedValue: sb.poppedValue
          };

          renderFrame(ctx, {
            mode: s.mode,
            chapterIndex: nextChapter,
            chapterProgress: nextProgress,
            showLabels: s.showLabels,
            showSubtitles: s.showSubtitles,
            timeSec: now / 1000,
            sandbox: sandboxState
          });

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [recorder, triggerChapterSpeech]);

  // Playback Handlers
  const handlePlayPause = () => {
    if (mode !== 'lesson') {
      setMode('lesson');
    }
    if (isPlaying) {
      setIsPlaying(false);
      speech.stop();
    } else {
      let targetIdx = chapterIndex;
      if (chapterIndex === CHAPTERS.length - 1 && chapterProgress >= 0.99) {
        targetIdx = 0;
        setChapterIndex(0);
        setChapterProgress(0);
      }
      setIsPlaying(true);
      triggerChapterSpeech(targetIdx, speed);
    }
  };

  const handleSelectChapter = (idx: number, autoPlay = true) => {
    setMode('lesson');
    setChapterIndex(idx);
    setChapterProgress(0);
    if (autoPlay) {
      setIsPlaying(true);
      triggerChapterSpeech(idx, speed);
    } else {
      setIsPlaying(false);
      speech.stop();
    }
  };

  const handleRestart = () => {
    setMode('lesson');
    setChapterIndex(0);
    setChapterProgress(0);
    setIsPlaying(true);
    triggerChapterSpeech(0, speed);
  };

  const handlePrevChapter = () => {
    const prev = Math.max(0, chapterIndex - 1);
    handleSelectChapter(prev, isPlaying);
  };

  const handleNextChapter = () => {
    const next = Math.min(CHAPTERS.length - 1, chapterIndex + 1);
    handleSelectChapter(next, isPlaying);
  };

  const handleSpeedChange = (newSpeed: SpeedOption) => {
    setSpeed(newSpeed);
    if (isPlaying && mode === 'lesson') {
      triggerChapterSpeech(chapterIndex, newSpeed);
    }
  };

  const handleToggleManualRecord = () => {
    if (recorder.isRecording) {
      setAutoRecordCycle(false);
      recorder.stopRecording();
      return;
    }
    const canvas = canvasRef.current;
    if (canvas) {
      recorder.startRecording(canvas);
    }
  };

  const handleRecordFullLesson = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (recorder.isRecording) {
      setAutoRecordCycle(false);
      recorder.stopRecording();
      return;
    }
    setMode('lesson');
    setChapterIndex(0);
    setChapterProgress(0);
    const started = recorder.startRecording(canvas);
    if (started) {
      setAutoRecordCycle(true);
      setIsPlaying(true);
      triggerChapterSpeech(0, speed);
    }
  };

  // Sandbox Handlers
  const handlePushItem = (rawValue?: string) => {
    const value = (rawValue ?? newItemInput).trim();
    if (!value || sandboxItems.length >= MAX_SANDBOX_ITEMS) return;
    const next = [...sandboxItems, value];
    const newIdx = next.length - 1;
    setSandboxItems(next);
    setInspectedIndex(newIdx);
    setLastActionType('push');
    setPoppedValue(undefined);
    setLastActionLabel(
      `materias.push("${value}") -> encaixado em [${newIdx}] (0x${(0x100 + newIdx).toString(16).toUpperCase()}) | length === ${next.length}`
    );
    if (!rawValue) setNewItemInput('');
    setMode('sandbox');
    setIsPlaying(false);
  };

  const handlePopItem = () => {
    if (sandboxItems.length === 0) return;
    const removed = sandboxItems[sandboxItems.length - 1];
    const next = sandboxItems.slice(0, -1);
    setPoppedValue(removed);
    setSandboxItems(next);
    setLastActionType('pop');
    setInspectedIndex(next.length > 0 ? next.length - 1 : null);
    setLastActionLabel(
      `materias.pop() -> removeu "${removed}" | novo length === ${next.length}`
    );
    setMode('sandbox');
    setIsPlaying(false);
  };

  const handleInspectIndex = (idx: number) => {
    setMode('sandbox');
    setIsPlaying(false);
    setInspectedIndex(idx);
    setLastActionType('inspect');
    setPoppedValue(undefined);
    if (idx >= sandboxItems.length || idx < 0) {
      setLastActionLabel(
        `materias[${idx}] === undefined  |  [${idx}] não existe na estante! (length é ${sandboxItems.length})`
      );
    } else if (idx === sandboxItems.length - 1) {
      setLastActionLabel(
        `Último: materias[length - 1] = materias[${idx}] === "${sandboxItems[idx]}" (0x${(0x100 + idx).toString(16).toUpperCase()})`
      );
    } else if (idx === 0) {
      setLastActionLabel(
        `Primeiro: materias[0] === "${sandboxItems[0]}" (offset 0 em 0x100)`
      );
    } else {
      setLastActionLabel(
        `materias[${idx}] === "${sandboxItems[idx]}" (0x100 + ${idx} = 0x${(0x100 + idx).toString(16).toUpperCase()})`
      );
    }
  };

  const handleResetSandbox = () => {
    setSandboxItems(INITIAL_MATERIAS);
    setInspectedIndex(0);
    setLastActionType('reset');
    setPoppedValue(undefined);
    setLastActionLabel(
      'Estante restaurada: ["HTML", "CSS", "JavaScript", "React"] | length === 4'
    );
    setMode('sandbox');
    setIsPlaying(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark (single text element) */}
          <button
            type="button"
            onClick={() => handleSelectChapter(0, false)}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-sky-700 transition-colors"
          >
            Memória RAM & Arrays JS
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Navegação de módulos"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => handleSelectChapter(0, true)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                mode === 'lesson' && chapterIndex === 0
                  ? 'text-sky-700 border-b-2 border-sky-600 font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              1945 EDVAC
            </button>
            <button
              type="button"
              onClick={() => handleSelectChapter(1, true)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                mode === 'lesson' && chapterIndex === 1
                  ? 'text-sky-700 border-b-2 border-sky-600 font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              1967 Índice 0
            </button>
            <button
              type="button"
              onClick={() => handleSelectChapter(2, true)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                mode === 'lesson' && chapterIndex === 2
                  ? 'text-sky-700 border-b-2 border-sky-600 font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              1995 Dinâmico
            </button>
            <button
              type="button"
              onClick={() => handleSelectChapter(3, true)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                mode === 'lesson' && (chapterIndex === 3 || chapterIndex === 4)
                  ? 'text-sky-700 border-b-2 border-sky-600 font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              Estante [0..N-1]
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('sandbox');
                setIsPlaying(false);
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                mode === 'sandbox'
                  ? 'text-sky-700 border-b-2 border-sky-600 font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              Laboratório
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleManualRecord}
              disabled={!recorder.supported}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                recorder.isRecording
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {recorder.isRecording ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span className="font-mono tabular-nums">
                    REC {formatTimer(recorder.elapsedSeconds)} · Parar
                  </span>
                </>
              ) : (
                <>
                  <Video className="w-4 h-4" />
                  <span>Gravar Vídeo</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Zone Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Interactive 2D Canvas Stage + Study Controls */}
        <section className="xl:col-span-8 flex flex-col gap-4">
          {/* Mode Switcher Bar (Clean segmented control) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('lesson')}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'lesson'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Aula Animada (5 Fases)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('sandbox');
                  setIsPlaying(false);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'sandbox'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Laboratório da Estante</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
              <span>1280×720 · 60 FPS</span>
              <span aria-hidden="true">·</span>
              <span>
                {mode === 'lesson'
                  ? `Fase ${chapterIndex + 1}/${CHAPTERS.length}`
                  : `materias.length === ${sandboxItems.length}`}
              </span>
            </div>
          </div>

          {/* 16:9 High-DPI Canvas Container */}
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-300 bg-slate-950 shadow-sm">
            <canvas
              ref={canvasRef}
              className="w-full h-full block"
              aria-label="Animação 2D didática sobre memória RAM e arrays em JavaScript"
            />
          </div>

          {/* Segmented 5-Phase Progress Bar (visible in Lesson mode) */}
          {mode === 'lesson' && (
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="grid grid-cols-5 gap-2">
                {CHAPTERS.map((ch, idx) => {
                  const isCurrent = idx === chapterIndex;
                  const fillPct =
                    idx < chapterIndex
                      ? 100
                      : isCurrent
                        ? Math.round(chapterProgress * 100)
                        : 0;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleSelectChapter(idx, true)}
                      className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-md p-1"
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span
                          className={`font-semibold truncate ${
                            isCurrent
                              ? 'text-sky-700'
                              : idx < chapterIndex
                                ? 'text-slate-700'
                                : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                        >
                          {idx + 1}. {ch.shortTitle}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${
                            isCurrent
                              ? 'bg-sky-600'
                              : idx < chapterIndex
                                ? 'bg-emerald-500'
                                : 'bg-transparent'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unified Transport, Voice, Labels & Video Export Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            {/* Transport Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePlayPause}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying && mode === 'lesson' ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Reproduzir</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePrevChapter}
                disabled={chapterIndex === 0 && mode === 'lesson'}
                aria-label="Fase Anterior"
                className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                onClick={handleNextChapter}
                disabled={chapterIndex === CHAPTERS.length - 1 && mode === 'lesson'}
                aria-label="Próxima Fase"
                className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Próxima</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Reiniciar Aula"
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reiniciar</span>
              </button>

              {/* Speed Selector */}
              <div
                className="inline-flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg ml-1"
                role="group"
                aria-label="Velocidade da animação"
              >
                {([0.5, 1, 1.5] as SpeedOption[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => handleSpeedChange(sp)}
                    className={`px-2.5 py-1 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      speed === sp
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>

            {/* Canvas Toggles, Narration Voice & Full-Cycle Export */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showLabels
                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Rótulos: {showLabels ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSubtitles((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSubtitles
                    ? 'border-sky-200 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Subtitles className="w-3.5 h-3.5" />
                <span>Legendas: {showSubtitles ? 'ON' : 'OFF'}</span>
              </button>

              {speech.supported && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      speech.setVoiceEnabled(!speech.voiceEnabled)
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      speech.voiceEnabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {speech.voiceEnabled ? (
                      <Volume2 className="w-3.5 h-3.5" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5" />
                    )}
                    <span>
                      Voz: {speech.voiceEnabled ? 'ON' : 'OFF'}
                      {speech.isSpeaking ? ' · Falando' : ''}
                    </span>
                  </button>

                  {speech.voices.length > 1 && speech.voiceEnabled && (
                    <select
                      aria-label="Selecionar voz da narração"
                      value={speech.selectedVoiceURI}
                      onChange={(e) =>
                        speech.setSelectedVoiceURI(e.target.value)
                      }
                      className="h-[40px] max-w-[155px] truncate text-xs border border-slate-200 rounded-lg px-2 bg-white text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                    >
                      {speech.voices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {recorder.supported && (
                <button
                  type="button"
                  onClick={handleRecordFullLesson}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    autoRecordCycle && recorder.isRecording
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <CircleDot className="w-3.5 h-3.5" />
                  <span>
                    {autoRecordCycle && recorder.isRecording
                      ? 'Gravando Aula Completa...'
                      : 'Gravar Aula Completa'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {recorder.exportNotice && (
            <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
              {recorder.exportNotice}
            </p>
          )}
        </section>

        {/* Right Zone: Pedagogical Guide & Interactive Estante Sandbox */}
        <aside className="xl:col-span-4 flex flex-col gap-5">
          {mode === 'lesson' ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-mono font-semibold text-sky-700">
                    Capítulo {currentChapter.id + 1} de {CHAPTERS.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{currentChapter.year}</span>
                </div>
                <h1 className="text-xl font-bold text-slate-900 leading-snug">
                  {currentChapter.title}
                </h1>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {currentChapter.summary}
              </p>

              <pre className="bg-slate-900 text-slate-100 rounded-lg p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
                <code>{currentChapter.codeSnippet}</code>
              </pre>

              <div className="border-t border-slate-200 pt-4">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                  O que observar na animação
                </h2>
                <ul className="space-y-2 text-sm text-slate-700">
                  {currentChapter.keyTakeaways.map((point, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-semibold text-sky-700 mt-0.5">
                        0{i + 1}.
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-200 pt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('sandbox');
                    setIsPlaying(false);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Testar na Estante Interativa (.push / .pop)</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-mono font-semibold text-sky-700">
                    Simulador ao Vivo
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    length === {sandboxItems.length}
                  </span>
                </div>
                <h1 className="text-xl font-bold text-slate-900">
                  Estante Numerada & Memória RAM
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Adicione ou remova itens para ver o encaixe dinâmico na RAM e
                  teste o último índice válido versus{' '}
                  <code className="font-mono text-rose-600">undefined</code>.
                </p>
              </div>

              {/* .push() Controls */}
              <div className="border-t border-slate-200 pt-4 flex flex-col gap-3">
                <label
                  htmlFor="push-item-input"
                  className="text-xs font-semibold text-slate-700 font-mono"
                >
                  materias.push(novoItem)
                </label>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handlePushItem();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    id="push-item-input"
                    type="text"
                    maxLength={14}
                    value={newItemInput}
                    onChange={(e) => setNewItemInput(e.target.value)}
                    placeholder="Ex: TypeScript"
                    className="flex-1 min-w-0 h-[40px] px-3 text-sm font-mono border border-slate-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                  />
                  <button
                    type="submit"
                    disabled={
                      !newItemInput.trim() ||
                      sandboxItems.length >= MAX_SANDBOX_ITEMS
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>.push()</span>
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5">
                  {PRESET_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      disabled={sandboxItems.length >= MAX_SANDBOX_ITEMS}
                      onClick={() => handlePushItem(topic)}
                      className="px-2.5 py-1.5 text-xs font-mono font-medium rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + "{topic}"
                    </button>
                  ))}
                </div>
              </div>

              {/* .pop() & Reset */}
              <div className="border-t border-slate-200 pt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePopItem}
                  disabled={sandboxItems.length === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-semibold rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>materias.pop()</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetSandbox}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restaurar</span>
                </button>
              </div>

              {/* Index Inspector Buttons */}
              <div className="border-t border-slate-200 pt-4 flex flex-col gap-2.5">
                <span className="text-xs font-semibold text-slate-700">
                  Inspecionar gaveta por índice:
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={sandboxItems.length === 0}
                    onClick={() => handleInspectIndex(0)}
                    className={`px-3 py-2 min-h-[40px] text-xs font-mono font-semibold rounded-lg border text-left transition-colors whitespace-nowrap truncate cursor-pointer disabled:opacity-40 ${
                      inspectedIndex === 0
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Primeiro: [0]
                  </button>

                  <button
                    type="button"
                    disabled={sandboxItems.length === 0}
                    onClick={() =>
                      handleInspectIndex(sandboxItems.length - 1)
                    }
                    className={`px-3 py-2 min-h-[40px] text-xs font-mono font-semibold rounded-lg border text-left transition-colors whitespace-nowrap truncate cursor-pointer disabled:opacity-40 ${
                      inspectedIndex === sandboxItems.length - 1
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Último: [length - 1]
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleInspectIndex(sandboxItems.length)}
                  className={`w-full px-3 py-2 min-h-[40px] text-xs font-mono font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                    inspectedIndex === sandboxItems.length
                      ? 'border-rose-600 bg-rose-50 text-rose-900'
                      : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                  }`}
                >
                  Testar materias[{sandboxItems.length}] (não existe → undefined)
                </button>

                {sandboxItems.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {sandboxItems.map((item, idx) => (
                      <button
                        key={`${item}-${idx}`}
                        type="button"
                        onClick={() => handleInspectIndex(idx)}
                        className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          inspectedIndex === idx
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        [{idx}] {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-3 text-xs text-slate-500 font-mono flex items-center justify-between">
                <span>Capacidade visual: {sandboxItems.length}/{MAX_SANDBOX_ITEMS}</span>
                <span>Último válido: {sandboxItems.length > 0 ? sandboxItems.length - 1 : '—'}</span>
              </div>
            </div>
          )}

          {/* Chapter Quick Index Card (always reachable) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Linha do Tempo da Aula
            </h2>
            <div className="flex flex-col divide-y divide-slate-100">
              {CHAPTERS.map((ch, idx) => {
                const active = mode === 'lesson' && chapterIndex === idx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleSelectChapter(idx, true)}
                    className={`py-2.5 px-2 text-left flex items-center justify-between gap-3 rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-50 text-sky-900 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-sm truncate">
                      {idx + 1}. {ch.shortTitle}
                    </span>
                    <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
                      {ch.year}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
