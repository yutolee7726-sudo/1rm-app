"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type TimerMode = "FORTIME" | "AMRAP" | "EMOM" | "TABATA";
type Phase = "IDLE" | "PREP" | "WORK" | "REST" | "DONE";

export default function WodTimer() {
  const [mode, setMode] = useState<TimerMode>("AMRAP");
  const [prepSec, setPrepSec] = useState<number>(10);

  // 설정값
  const [capMin, setCapMin] = useState<number>(12); // FOR TIME 타임캡 (0이면 무제한)
  const [amrapMin, setAmrapMin] = useState<number>(12);
  const [emomIntervalSec, setEmomIntervalSec] = useState<number>(60);
  const [emomRounds, setEmomRounds] = useState<number>(10);
  const [workSec, setWorkSec] = useState<number>(20);
  const [restSec, setRestSec] = useState<number>(10);
  const [tabataRounds, setTabataRounds] = useState<number>(8);

  // 실행 상태
  const [phase, setPhase] = useState<Phase>("IDLE");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const audioCtxRef = useRef<AudioContext | null>(null);

  // 체육관 타이머 비프음 생성 (Web Audio API)
  const playBeep = useCallback(
    (freq = 880, duration = 0.15, type: OscillatorType = "sine") => {
      if (!soundOn || typeof window === "undefined") return;
      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.35, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // 오디오 차단 예외 무시
      }
    },
    [soundOn]
  );

  // 실제 운동 시작 세팅
  const startWorkoutPhase = useCallback(() => {
    playBeep(1100, 0.45, "triangle");
    setCurrentRound(1);
    if (mode === "FORTIME") {
      setPhase("WORK");
      setSeconds(0);
    } else if (mode === "AMRAP") {
      setPhase("WORK");
      setSeconds(amrapMin * 60);
    } else if (mode === "EMOM") {
      setPhase("WORK");
      setSeconds(emomIntervalSec);
    } else if (mode === "TABATA") {
      setPhase("WORK");
      setSeconds(workSec);
    }
  }, [mode, amrapMin, emomIntervalSec, workSec, playBeep]);

  // 타이머 틱 로직
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSeconds((prev) => {
        // 1. 준비 카운트다운 (PREP)
        if (phase === "PREP") {
          if (prev <= 4 && prev > 1) playBeep(750, 0.12);
          if (prev <= 1) {
            startWorkoutPhase();
            return 0;
          }
          return prev - 1;
        }

        // 2. FOR TIME (카운트업)
        if (mode === "FORTIME" && phase === "WORK") {
          const next = prev + 1;
          const capTotal = capMin * 60;
          if (capTotal > 0) {
            if (capTotal - next <= 3 && capTotal - next >= 1) playBeep(750, 0.12);
            if (next >= capTotal) {
              playBeep(1200, 0.6, "sawtooth");
              setPhase("DONE");
              setIsRunning(false);
              return capTotal;
            }
          }
          return next;
        }

        // 3. AMRAP (카운트다운)
        if (mode === "AMRAP" && phase === "WORK") {
          if (prev <= 4 && prev > 1) playBeep(750, 0.12);
          if (prev <= 1) {
            playBeep(1200, 0.6, "sawtooth");
            setPhase("DONE");
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        }

        // 4. EMOM (매 라운드 반복)
        if (mode === "EMOM" && phase === "WORK") {
          if (prev <= 4 && prev > 1) playBeep(750, 0.12);
          if (prev <= 1) {
            if (currentRound < emomRounds) {
              playBeep(1050, 0.35, "triangle");
              setCurrentRound((r) => r + 1);
              return emomIntervalSec;
            } else {
              playBeep(1200, 0.6, "sawtooth");
              setPhase("DONE");
              setIsRunning(false);
              return 0;
            }
          }
          return prev - 1;
        }

        // 5. TABATA / INTERVAL (운동 <-> 휴식)
        if (mode === "TABATA") {
          if (prev <= 4 && prev > 1) playBeep(750, 0.12);
          if (prev <= 1) {
            if (phase === "WORK") {
              if (restSec > 0) {
                playBeep(600, 0.3, "sine");
                setPhase("REST");
                return restSec;
              } else if (currentRound < tabataRounds) {
                playBeep(1050, 0.35, "triangle");
                setCurrentRound((r) => r + 1);
                return workSec;
              } else {
                playBeep(1200, 0.6, "sawtooth");
                setPhase("DONE");
                setIsRunning(false);
                return 0;
              }
            } else if (phase === "REST") {
              if (currentRound < tabataRounds) {
                playBeep(1050, 0.35, "triangle");
                setCurrentRound((r) => r + 1);
                setPhase("WORK");
                return workSec;
              } else {
                playBeep(1200, 0.6, "sawtooth");
                setPhase("DONE");
                setIsRunning(false);
                return 0;
              }
            }
          }
          return prev - 1;
        }

        return prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [
    isRunning,
    phase,
    mode,
    capMin,
    currentRound,
    emomRounds,
    emomIntervalSec,
    workSec,
    restSec,
    tabataRounds,
    playBeep,
    startWorkoutPhase,
  ]);

  const handleStart = () => {
    if (phase === "IDLE" || phase === "DONE") {
      if (prepSec > 0) {
        playBeep(700, 0.12);
        setPhase("PREP");
        setSeconds(prepSec);
      } else {
        startWorkoutPhase();
      }
    }
    setIsRunning(true);
  };

  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setIsRunning(false);
    setPhase("IDLE");
    setCurrentRound(1);
    if (mode === "FORTIME") setSeconds(0);
    else if (mode === "AMRAP") setSeconds(amrapMin * 60);
    else if (mode === "EMOM") setSeconds(emomIntervalSec);
    else if (mode === "TABATA") setSeconds(workSec);
  };

  const selectMode = (newMode: TimerMode) => {
    setIsRunning(false);
    setPhase("IDLE");
    setCurrentRound(1);
    setMode(newMode);
    if (newMode === "FORTIME") setSeconds(0);
    else if (newMode === "AMRAP") setSeconds(amrapMin * 60);
    else if (newMode === "EMOM") setSeconds(emomIntervalSec);
    else if (newMode === "TABATA") setSeconds(workSec);
  };

  // MM:SS 포맷 변환
  const formatTime = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // 상태별 색상 테마
  const phaseTheme = {
    IDLE: { label: "READY", color: "#38BDF8", border: "rgba(56, 189, 248, 0.3)" },
    PREP: { label: "GET READY", color: "#FACC15", border: "rgba(250, 204, 21, 0.5)" },
    WORK: { label: "WORK 🔥", color: "#A3E635", border: "rgba(163, 230, 53, 0.55)" },
    REST: { label: "REST 😮‍💨", color: "#FB923C", border: "rgba(251, 146, 60, 0.55)" },
    DONE: { label: "TIME! 🎉", color: "#F472B6", border: "rgba(244, 114, 182, 0.55)" },
  }[phase];

  const displaySeconds =
    phase === "IDLE"
      ? mode === "FORTIME"
        ? 0
        : mode === "AMRAP"
        ? amrapMin * 60
        : mode === "EMOM"
        ? emomIntervalSec
        : workSec
      : seconds;

  return (
    <div className="space-y-4">
      {/* 모드 선택 버튼 4종 */}
      <div className="grid grid-cols-4 gap-1.5 bg-[#111827] p-1.5 rounded-xl border border-white/10">
        {(["FORTIME", "AMRAP", "EMOM", "TABATA"] as TimerMode[]).map((m) => (
          <button
            key={m}
            onClick={() => selectMode(m)}
            className={`py-2 rounded-lg text-xs font-extrabold tracking-wide transition ${
              mode === m
                ? "bg-[#1E293B] text-[#38BDF8] shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {m === "FORTIME" ? "FOR TIME" : m}
          </button>
        ))}
      </div>

      {/* 메인 대형 디지털 타이머 디스플레이 */}
      <div
        className="rounded-2xl p-6 text-center transition-all duration-300"
        style={{
          background: "radial-gradient(circle at top, rgba(30,41,59,0.9), rgba(9,13,22,0.95))",
          border: `1.5px solid ${phaseTheme.border}`,
          boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
        }}
      >
        <div className="flex items-center justify-between mb-2">
          <span
            className="px-3 py-1 rounded-full text-xs font-extrabold tracking-wider"
            style={{
              backgroundColor: "rgba(255,255,255,0.06)",
              color: phaseTheme.color,
            }}
          >
            {phaseTheme.label}
          </span>

          {(mode === "EMOM" || mode === "TABATA") && (
            <span className="text-xs font-bold text-slate-300">
              ROUND{" "}
              <strong style={{ color: phaseTheme.color }}>
                {currentRound} / {mode === "EMOM" ? emomRounds : tabataRounds}
              </strong>
            </span>
          )}

          <button
            onClick={() => setSoundOn(!soundOn)}
            className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/5 text-slate-300 hover:bg-white/10"
          >
            {soundOn ? "🔊 소리 ON" : "🔇 무음"}
          </button>
        </div>

        {/* 디지털 숫자 */}
        <div
          className="font-black tracking-tight my-3 select-none tabular-nums"
          style={{
            fontSize: "clamp(3.6rem, 16vw, 5.2rem)",
            lineHeight: 1.05,
            color: phaseTheme.color,
          }}
        >
          {formatTime(displaySeconds)}
        </div>

        {/* 컨트롤 버튼 */}
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          {!isRunning ? (
            <button
              onClick={handleStart}
              className="py-3 rounded-xl font-extrabold text-sm text-slate-950 bg-[#A3E635] hover:brightness-110 transition"
            >
              ▶ {phase === "IDLE" || phase === "DONE" ? "시작하기" : "계속하기"}
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="py-3 rounded-xl font-extrabold text-sm text-slate-950 bg-[#FACC15] hover:brightness-110 transition"
            >
              ⏸ 일시정지
            </button>
          )}
          <button
            onClick={handleReset}
            className="py-3 rounded-xl font-bold text-sm text-slate-200 bg-[#1E293B] border border-white/10 hover:bg-slate-700 transition"
          >
            ↺ 초기화
          </button>
        </div>
      </div>

      {/* 모드별 세부 설정 패널 */}
      <div className="bg-[#111827] border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          ⚙️ 타이머 설정
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <label className="block text-xs text-slate-400 mb-1">준비 카운트다운 (초)</label>
            <input
              type="number"
              min={0}
              max={30}
              value={prepSec}
              disabled={isRunning}
              onChange={(e) => setPrepSec(Math.max(0, Number(e.target.value)))}
              className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
            />
          </div>

          {mode === "FORTIME" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">타임캡 (분 · 0=무제한)</label>
              <input
                type="number"
                min={0}
                max={99}
                value={capMin}
                disabled={isRunning}
                onChange={(e) => setCapMin(Math.max(0, Number(e.target.value)))}
                className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
              />
            </div>
          )}

          {mode === "AMRAP" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">총 운동 시간 (분)</label>
              <input
                type="number"
                min={1}
                max={99}
                value={amrapMin}
                disabled={isRunning}
                onChange={(e) => setAmrapMin(Math.max(1, Number(e.target.value)))}
                className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
              />
            </div>
          )}

          {mode === "EMOM" && (
            <>
              <div>
                <label className="block text-xs text-slate-400 mb-1">라운드당 시간 (초)</label>
                <input
                  type="number"
                  min={10}
                  max={600}
                  step={10}
                  value={emomIntervalSec}
                  disabled={isRunning}
                  onChange={(e) => setEmomIntervalSec(Math.max(10, Number(e.target.value)))}
                  className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">총 라운드 수</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={emomRounds}
                  disabled={isRunning}
                  onChange={(e) => setEmomRounds(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
                />
              </div>
            </>
          )}

          {mode === "TABATA" && (
            <>
              <div>
                <label className="block text-xs text-slate-400 mb-1">운동 시간 Work (초)</label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  step={5}
                  value={workSec}
                  disabled={isRunning}
                  onChange={(e) => setWorkSec(Math.max(5, Number(e.target.value)))}
                  className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">휴식 시간 Rest (초)</label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  step={5}
                  value={restSec}
                  disabled={isRunning}
                  onChange={(e) => setRestSec(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">총 라운드 수</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={tabataRounds}
                  disabled={isRunning}
                  onChange={(e) => setTabataRounds(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-[#090D16] border border-white/10 rounded-lg px-3 py-2 text-slate-100 font-bold"
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
