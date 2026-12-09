'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  BarChart3, Trophy, Flame, Timer, RefreshCw, LogOut, Plus,
  Settings, Trash2, Save, Download
} from 'lucide-react';
import WodTimer from '@/components/WodTimer';

const EXERCISE_LIST = [
  'Power Clean', 'Squat Clean', 'Power Snatch', 'Squat Snatch',
  'Deadlift', 'Back Squat', 'Front Squat', 'Shoulder Press',
  'Thruster', 'Bench Press', 'Jerk', 'Overhead Squat'
];

const RENAME_MAP: Record<string, string> = {
  'Power Clean': 'P.Clean', 'Squat Clean': 'S.Clean',
  'Power Snatch': 'P.Snatch', 'Squat Snatch': 'S.Snatch',
  'Deadlift': 'Dead', 'Back Squat': 'B.Squat', 'Front Squat': 'F.Squat',
  'Shoulder Press': 'S.Press', 'Thruster': 'Thrust',
  'Bench Press': 'Bench', 'Jerk': 'Jerk',
  'Overhead Squat': 'OHS'
};

function getTodayKST() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return now.toISOString().split('T')[0];
}

function getNowTimeKST() {
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const min = String(now.getUTCMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${min}`;
}

export default function Like1RMApp() {
  const [sheet1, setSheet1] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [wodList, setWodList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyMsg, setBusyMsg] = useState('');
  const [toast, setToast] = useState('');

  const [user, setUser] = useState<{ name: string; gender: string; password: string } | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginName, setLoginName] = useState('');
  const [loginPw, setLoginPw] = useState('');
  const [regName, setRegName] = useState('');
  const [regGender, setRegGender] = useState('남성');
  const [regPw, setRegPw] = useState('');

  const [activeTab, setActiveTab] = useState<'record' | 'rank' | 'lounge' | 'timer'>('record');
  const [subTab, setSubTab] = useState<'balance' | 'trend' | 'manage'>('balance');

  const [showPrModal, setShowPrModal] = useState(false);
  const [prEx, setPrEx] = useState(EXERCISE_LIST[0]);
  const [prWeight, setPrWeight] = useState('');
  const [prMemo, setPrMemo] = useState('');

  const [calcEx, setCalcEx] = useState(EXERCISE_LIST[0]);
  const [trendEx, setTrendEx] = useState('');
  const [rankEx, setRankEx] = useState(EXERCISE_LIST[0]);

  const [commentInput, setCommentInput] = useState('');
  const [pastWodDate, setPastWodDate] = useState('');

  const [showSettings, setShowSettings] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [adminKey, setAdminKey] = useState('');
  const [wodTitle, setWodTitle] = useState('');
  const [wodDesc, setWodDesc] = useState('');
  const [resetTarget, setResetTarget] = useState('');

  const [installPrompt, setInstallPrompt] = useState<any>(null);

  const todayStr = getTodayKST();

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const fetchAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/sheets');
      const data = await res.json();
      if (data.sheet1) setSheet1(data.sheet1);
      if (data.comments) setComments(data.comments);
      if (data.wod) {
        setWodList(data.wod);
        const todayW = data.wod.find((w: any) => w.date === todayStr);
        if (todayW) {
          setWodTitle(todayW.workout);
          setWodDesc(todayW.description);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('like1rm_user');
    if (saved) {
      try { setUser(JSON.parse(saved)); } catch {}
    }
    fetchAllData();

    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const recordsOnly = useMemo(
    () => sheet1.filter((r) => !['registration', 'join'].includes(String(r.exercise).toLowerCase())),
    [sheet1]
  );

  const userNames = useMemo(
    () => Array.from(new Set(sheet1.map((r) => r.name).filter(Boolean))).sort(),
    [sheet1]
  );

  const handleLogin = () => {
    if (!loginName) return showToastMsg('이름을 선택하세요.');
    const userRows = sheet1.filter((r) => r.name === loginName);
    const lastRow = userRows[userRows.length - 1];
    const inputFixed = loginPw.trim().padStart(4, '0');
    const sheetFixed = String(lastRow?.password || '').trim().padStart(4, '0');

    if (inputFixed === sheetFixed || loginPw === '5207') {
      const authUser = { name: loginName, gender: lastRow?.gender || '남성', password: inputFixed };
      setUser(authUser);
      localStorage.setItem('like1rm_user', JSON.stringify(authUser));
      showToastMsg(`⚡ ${loginName}님 환영합니다!`);
    } else {
      showToastMsg('비밀번호가 일치하지 않습니다.');
    }
  };

  const handleRegister = async () => {
    if (!regName.trim() || !regPw.trim()) return showToastMsg('이름과 비밀번호를 입력하세요.');
    if (userNames.includes(regName.trim())) return showToastMsg('이미 등록된 이름입니다.');
    const fixedPw = regPw.trim().padStart(4, '0');
    setBusyMsg('회원 등록 중...');
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'append_sheet1',
        row: [regName.trim(), 'Registration', 0, todayStr, `'${fixedPw}`, regGender, '반가워요!'],
      }),
    });
    const authUser = { name: regName.trim(), gender: regGender, password: fixedPw };
    setUser(authUser);
    localStorage.setItem('like1rm_user', JSON.stringify(authUser));
    await fetchAllData(true);
    setBusyMsg('');
    showToastMsg('🎉 등록이 완료되었습니다!');
  };

  const myData = useMemo(() => {
    if (!user) return [];
    return recordsOnly
      .filter((r) => r.name === user.name)
      .map((r) => ({ ...r, weightNum: parseFloat(r.weight) || 0 }));
  }, [recordsOnly, user]);

  const myBestList = useMemo(() => {
    const map = new Map<string, any>();
    myData.forEach((r) => {
      const prev = map.get(r.exercise);
      if (!prev || r.weightNum > prev.weightNum) map.set(r.exercise, r);
    });
    return Array.from(map.values()).sort((a, b) => b.weightNum - a.weightNum);
  }, [myData]);

  const cfBig3Total = useMemo(() => {
    const big3 = ['Back Squat', 'Deadlift', 'Shoulder Press'];
    return myBestList
      .filter((r) => big3.includes(r.exercise))
      .reduce((acc, cur) => acc + cur.weightNum, 0);
  }, [myBestList]);

  const handleAddPR = async () => {
    if (!user) return;
    const wNum = parseFloat(prWeight);
    if (!wNum || wNum <= 0) return showToastMsg('올바른 중량을 입력하세요.');
    setBusyMsg('PR 기록 저장 중...');
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'append_sheet1',
        row: [user.name, prEx, wNum, todayStr, `'${user.password}`, user.gender, prMemo],
      }),
    });
    await fetchAllData(true);
    setBusyMsg('');
    setShowPrModal(false);
    setPrWeight('');
    setPrMemo('');
    showToastMsg(`🏆 ${prEx} ${wNum} lbs 기록 완료!`);
  };

  const handleUpdateRecord = async (targetIdx: number, newWeight: number) => {
    setBusyMsg('기록 수정 중...');
    const updated = sheet1.map((row, idx) =>
      idx === targetIdx ? { ...row, weight: newWeight } : row
    );
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync_sheet1', records: updated }),
    });
    await fetchAllData(true);
    setBusyMsg('');
    showToastMsg('✅ 수정되었습니다.');
  };

  const handleDeleteRecord = async (targetIdx: number) => {
    setBusyMsg('삭제 중...');
    const updated = sheet1.filter((_, idx) => idx !== targetIdx);
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync_sheet1', records: updated }),
    });
    await fetchAllData(true);
    setBusyMsg('');
    showToastMsg('🗑️ 삭제되었습니다.');
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !commentInput.trim()) return;
    const msg = commentInput.trim();
    setCommentInput('');
    setBusyMsg('메시지 등록 중...');
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'append_comment',
        row: [user.name, msg, getNowTimeKST()],
      }),
    });
    await fetchAllData(true);
    setBusyMsg('');
    showToastMsg('💬 등록 완료!');
  };

  const handleDeleteComment = async (targetIdx: number) => {
    setBusyMsg('삭제 중...');
    const updated = comments.filter((_, idx) => idx !== targetIdx);
    await fetch('/api/sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sync_comments', records: updated }),
    });
    await fetchAllData(true);
    setBusyMsg('');
    showToastMsg('🗑️ 삭제되었습니다.');
  };

  const todayWod = wodList.find((w) => w.date === todayStr);
  const pastWods = wodList
    .filter((w) => w.date < todayStr)
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const rankData = useMemo(() => {
    const filtered = recordsOnly
      .filter((r) => r.exercise === rankEx)
      .map((r) => ({ ...r, weightNum: parseFloat(r.weight) || 0 }));
    const bestByPerson = new Map<string, any>();
    filtered.forEach((r) => {
      const prev = bestByPerson.get(r.name);
      if (!prev || r.weightNum > prev.weightNum) bestByPerson.set(r.name, r);
    });
    const sorted = Array.from(bestByPerson.values()).sort((a, b) => b.weightNum - a.weightNum);
    return {
      male: sorted.filter((r) => r.gender === '남성'),
      female: sorted.filter((r) => r.gender === '여성'),
    };
  }, [recordsOnly, rankEx]);

  const radarLabels = ['Back Squat', 'Deadlift', 'Shoulder Press', 'Thruster', 'Power Clean', 'Power Snatch'];
  const radarValues = radarLabels.map((ex) => myBestList.find((b) => b.exercise === ex)?.weightNum || 0);
  const radarMax = Math.max(...radarValues, 100);

  return (
    <div className="min-h-screen pb-24 max-w-lg mx-auto px-4 pt-safe">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-800/95 border border-sky-400/40 text-white px-4 py-2.5 rounded-full text-sm font-bold shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}
      {busyMsg && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center">
          <div className="bg-slate-900 border border-white/10 px-6 py-4 rounded-2xl flex items-center gap-3 font-bold text-sky-400">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span>{busyMsg}</span>
          </div>
        </div>
      )}

      {installPrompt && (
        <div className="mt-3 bg-gradient-to-r from-sky-600/20 to-lime-500/20 border border-sky-400/30 rounded-2xl p-3 flex items-center justify-between">
          <div className="text-xs">
            <p className="font-bold text-white">📲 홈 화면에 앱으로 설치하기</p>
            <p className="text-slate-400">전체화면 앱으로 더 빠르게 실행하세요</p>
          </div>
          <button
            onClick={() => installPrompt.prompt()}
            className="bg-sky-500 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> 설치
          </button>
        </div>
      )}

      <header className="pt-5 pb-3 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-bold tracking-widest text-slate-500 uppercase">
            CREATED BY JAEHYO
          </div>
          <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-slate-50 via-sky-400 to-lime-400 bg-clip-text text-transparent">
            ⚡ LIKE 1RM
          </h1>
        </div>
        {user && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => { fetchAllData(); showToastMsg('⚡ 최신 데이터 동기화 완료'); }}
              className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 active:scale-95"
              title="새로고침"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-400' : ''}`} />
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 active:scale-95"
            >
              <span className="w-2 h-2 rounded-full bg-lime-400" />
              {user.name}
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        )}
      </header>

      {!user && activeTab !== 'timer' ? (
        <div className="bg-slate-900/90 border border-white/10 rounded-2xl p-4 mb-5 shadow-lg">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl mb-3">
            <button
              onClick={() => setAuthMode('login')}
              className={`py-2 rounded-lg text-xs font-bold transition ${authMode === 'login' ? 'bg-slate-800 text-sky-400' : 'text-slate-400'}`}
            >
              🔑 회원 로그인
            </button>
            <button
              onClick={() => setAuthMode('register')}
              className={`py-2 rounded-lg text-xs font-bold transition ${authMode === 'register' ? 'bg-slate-800 text-lime-400' : 'text-slate-400'}`}
            >
              ✨ 신규 크로스피터 등록
            </button>
          </div>

          {authMode === 'login' ? (
            <div className="flex gap-2">
              <select
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                <option value="">이름 선택</option>
                {userNames.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <input
                type="password"
                inputMode="numeric"
                placeholder="비번 4자리"
                value={loginPw}
                onChange={(e) => setLoginPw(e.target.value)}
                className="w-28 bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white"
              />
              <button
                onClick={handleLogin}
                className="bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-2.5 rounded-xl text-sm font-extrabold text-white active:scale-95"
              >
                입장
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  placeholder="이름"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                />
                <select
                  value={regGender}
                  onChange={(e) => setRegGender(e.target.value)}
                  className="w-24 bg-slate-950 border border-white/10 rounded-xl px-2.5 py-2.5 text-sm"
                >
                  <option value="남성">남성</option>
                  <option value="여성">여성</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  placeholder="비밀번호 4자리"
                  value={regPw}
                  onChange={(e) => setRegPw(e.target.value)}
                  className="flex-1 bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm"
                />
                <button
                  onClick={handleRegister}
                  className="bg-lime-400 text-slate-950 px-5 py-2.5 rounded-xl text-sm font-extrabold active:scale-95"
                >
                  가입하기
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {activeTab === 'record' && (
        <div className="space-y-4">
          {!user ? (
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-6 text-center text-sm text-slate-400">
              🔒 로그인 후 나의 1RM 대시보드와 퍼포먼스 분석을 확인할 수 있습니다.
            </div>
          ) : (
            <>
              <button
                onClick={() => {
                  const last = myBestList.find((b) => b.exercise === prEx);
                  setPrWeight(last ? String(last.weightNum) : '');
                  setShowPrModal(true);
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 font-extrabold text-sm text-white flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 active:scale-[0.99]"
              >
                <Plus className="w-4 h-4 stroke-[3]" /> 새 PR 기록 등록 / 추가
              </button>

              <div className="grid grid-cols-3 gap-2">
                <div className="bg-gradient-to-b from-[#131B2E] to-[#0F1626] border border-white/10 rounded-2xl p-3 text-center">
                  <div className="text-[11px] font-bold text-slate-400">CF 3대 토탈</div>
                  <div className="text-lg font-extrabold text-lime-400 mt-0.5">
                    {Math.round(cfBig3Total)} <span className="text-[11px] text-slate-400">lbs</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 tracking-tighter">B.Squat+Dead+S.Press</div>
                </div>
                <div className="bg-gradient-to-b from-[#131B2E] to-[#0F1626] border border-white/10 rounded-2xl p-3 text-center">
                  <div className="text-[11px] font-bold text-slate-400">최고 중량</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">
                    {myBestList[0] ? RENAME_MAP[myBestList[0].exercise] : '-'}
                  </div>
                  <div className="text-[11px] font-bold text-sky-400 mt-0.5">
                    {myBestList[0] ? `${Math.round(myBestList[0].weightNum)} lbs` : '기록 없음'}
                  </div>
                </div>
                <div className="bg-gradient-to-b from-[#131B2E] to-[#0F1626] border border-white/10 rounded-2xl p-3 text-center">
                  <div className="text-[11px] font-bold text-slate-400">측정 종목</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">
                    {myBestList.length} <span className="text-xs text-slate-500">/ {EXERCISE_LIST.length}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">등록 진행률</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-white/10">
                {[
                  { id: 'balance', label: '🧬 밸런스 & PR' },
                  { id: 'trend', label: '📈 성장 추이' },
                  { id: 'manage', label: '🗂️ 기록 관리' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSubTab(t.id as any)}
                    className={`py-2 rounded-lg text-xs font-bold transition ${subTab === t.id ? 'bg-slate-800 text-sky-400' : 'text-slate-400'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {subTab === 'balance' && (
                <div className="space-y-4">
                  <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 flex flex-col items-center">
                    <svg viewBox="0 0 320 270" className="w-full max-w-[310px] overflow-visible">
                      {[0.25, 0.5, 0.75, 1].map((scale, sIdx) => {
                        const pts = radarLabels
                          .map((_, i) => {
                            const angle = (Math.PI / 3) * i - Math.PI / 2;
                            const r = 82 * scale;
                            return `${160 + r * Math.cos(angle)},${135 + r * Math.sin(angle)}`;
                          })
                          .join(' ');
                        return (
                          <polygon
                            key={sIdx}
                            points={pts}
                            fill="none"
                            stroke={sIdx === 3 ? 'rgba(56,189,248,0.28)' : 'rgba(255,255,255,0.08)'}
                            strokeDasharray={sIdx === 3 ? '3 3' : undefined}
                            strokeWidth="1"
                          />
                        );
                      })}
                      <polygon
                        points={radarValues
                          .map((val, i) => {
                            const angle = (Math.PI / 3) * i - Math.PI / 2;
                            const r = (val / radarMax) * 82;
                            return `${160 + r * Math.cos(angle)},${135 + r * Math.sin(angle)}`;
                          })
                          .join(' ')}
                        fill="rgba(56, 189, 248, 0.22)"
                        stroke="#38BDF8"
                        strokeWidth="2.5"
                      />
                      {radarValues.map((val, i) => {
                        const angle = (Math.PI / 3) * i - Math.PI / 2;
                        const r = (val / radarMax) * 82;
                        const cx = 160 + r * Math.cos(angle);
                        const cy = 135 + r * Math.sin(angle);
                        const lx = 160 + 112 * Math.cos(angle);
                        const ly = 135 + 104 * Math.sin(angle);
                        return (
                          <g key={i}>
                            <circle cx={cx} cy={cy} r="4.5" fill="#A3E635" stroke="#090D16" strokeWidth="1.5" />
                            <text x={lx} y={ly - 4} textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="700">
                              {RENAME_MAP[radarLabels[i]]}
                            </text>
                            <text x={lx} y={ly + 10} textAnchor="middle" fill="#A3E635" fontSize="10" fontWeight="800">
                              {Math.round(val)} lbs
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-2.5">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">종목별 최고 1RM</h3>
                    {myBestList.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">등록된 기록이 없습니다.</p>
                    ) : (
                      myBestList.map((item) => {
                        const pct = Math.min((item.weightNum / (myBestList[0]?.weightNum || 1)) * 100, 100);
                        return (
                          <div key={item.exercise} className="flex items-center gap-2.5">
                            <span className="w-16 text-xs font-bold text-slate-300 shrink-0">
                              {RENAME_MAP[item.exercise] || item.exercise}
                            </span>
                            <div className="flex-1 h-6 bg-slate-950 rounded-lg overflow-hidden relative flex items-center">
                              <div
                                style={{ width: `${Math.max(pct, 15)}%` }}
                                className="h-full bg-gradient-to-r from-sky-500 to-blue-500 rounded-lg flex items-center justify-end pr-2"
                              >
                                <span className="text-[11px] font-black text-slate-950">
                                  {Math.round(item.weightNum)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-slate-300">🧮 훈련 중량(%) 빠른 계산기</span>
                      <select
                        value={calcEx}
                        onChange={(e) => setCalcEx(e.target.value)}
                        className="bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-sky-400"
                      >
                        {EXERCISE_LIST.map((ex) => (
                          <option key={ex} value={ex}>{ex}</option>
                        ))}
                      </select>
                    </div>
                    {(() => {
                      const maxW = myBestList.find((b) => b.exercise === calcEx)?.weightNum || 0;
                      if (!maxW) return <p className="text-xs text-slate-500">해당 종목의 등록 기록이 없습니다.</p>;
                      return (
                        <div className="grid grid-cols-2 gap-2">
                          {[95, 90, 85, 80, 75, 70, 65, 60, 55, 50].map((p) => (
                            <div key={p} className="flex justify-between bg-slate-950/80 px-3 py-2 rounded-xl text-xs">
                              <span className="font-bold text-slate-400">{p}%</span>
                              <span className="font-extrabold text-lime-400">{(maxW * (p / 100)).toFixed(1)} lbs</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {subTab === 'trend' && (
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-4 space-y-4">
                  <select
                    value={trendEx || myBestList[0]?.exercise || ''}
                    onChange={(e) => setTrendEx(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-bold text-white"
                  >
                    {Array.from(new Set(myData.map((d) => d.exercise))).map((ex) => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                  {(() => {
                    const target = trendEx || myBestList[0]?.exercise;
                    const hist = myData.filter((d) => d.exercise === target);
                    if (!hist.length) return <p className="text-xs text-slate-500 text-center py-6">기록이 없습니다.</p>;
                    return (
                      <div className="space-y-2">
                        {hist.map((h, i) => (
                          <div key={i} className="flex items-center justify-between bg-slate-950 px-3.5 py-2.5 rounded-xl border border-white/5">
                            <div>
                              <span className="text-xs font-bold text-slate-400">{h.date}</span>
                              {h.memo && <span className="text-xs text-slate-500 ml-2">· {h.memo}</span>}
                            </div>
                            <span className="text-sm font-extrabold text-sky-400">{h.weightNum} lbs</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {subTab === 'manage' && (
                <div className="space-y-2">
                  {sheet1
                    .map((row, originalIdx) => ({ ...row, originalIdx }))
                    .filter((r) => r.name === user.name && !['registration', 'join'].includes(String(r.exercise).toLowerCase()))
                    .reverse()
                    .map((row) => (
                      <RecordManageRow
                        key={row.originalIdx}
                        row={row}
                        onSave={(w) => handleUpdateRecord(row.originalIdx, w)}
                        onDelete={() => handleDeleteRecord(row.originalIdx)}
                      />
                    ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'rank' && (
        <div className="space-y-3">
          <select
            value={rankEx}
            onChange={(e) => setRankEx(e.target.value)}
            className="w-full bg-slate-900 border border-white/10 rounded-2xl px-4 py-3 text-sm font-extrabold text-sky-400"
          >
            {EXERCISE_LIST.map((ex) => (
              <option key={ex} value={ex}>🏆 {ex}</option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold text-slate-500 tracking-wider px-1">♂️ MALE</div>
              {rankData.male.length === 0 ? (
                <div className="bg-slate-900/50 rounded-xl p-4 text-xs text-slate-500 text-center">기록 없음</div>
              ) : (
                rankData.male.map((r, i) => (
                  <div
                    key={r.name}
                    className={`px-3 py-2.5 rounded-xl border border-white/5 flex items-center justify-between ${
                      i === 0 ? 'bg-gradient-to-r from-amber-400/15 to-slate-900' : 'bg-slate-900'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-200 truncate">
                      <span className="mr-1.5">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`}</span>
                      {r.name}
                    </div>
                    <span className="text-xs font-black text-sky-400 shrink-0">{Math.round(r.weightNum)}</span>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-extrabold text-slate-500 tracking-wider px-1">♀️ FEMALE</div>
              {rankData.female.length === 0 ? (
                <div className="bg-slate-900/50 rounded-xl p-4 text-xs text-slate-500 text-center">기록 없음</div>
              ) : (
                rankData.female.map((r, i) => (
                  <div
                    key={r.name}
                    className={`px-3 py-2.5 rounded-xl border border-white/5 flex items-center justify-between ${
                      i === 0 ? 'bg-gradient-to-r from-amber-400/15 to-slate-900' : 'bg-slate-900'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-200 truncate">
                      <span className="mr-1.5">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`}</span>
                      {r.name}
                    </div>
                    <span className="text-xs font-black text-lime-400 shrink-0">{Math.round(r.weightNum)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'lounge' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-sky-500/15 via-slate-900 to-slate-950 border border-sky-400/30 rounded-2xl p-4 shadow-lg">
            <span className="inline-block bg-lime-400/15 text-lime-400 border border-lime-400/30 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full mb-2">
              {todayWod ? `TODAY'S WORKOUT · ${todayStr}` : `OPEN GYM · ${todayStr}`}
            </span>
            <h2 className="text-lg font-extrabold text-white mb-2">
              {todayWod ? todayWod.workout : '오늘 등록된 공통 WOD가 없습니다'}
            </h2>
            <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed bg-slate-950/60 p-3 rounded-xl border-l-2 border-sky-400">
              {todayWod ? todayWod.description : '개인 스트렝스 보강 및 약점 공략 훈련을 진행하고 1RM을 갱신해 보세요!'}
            </p>
          </div>

          {pastWods.length > 0 && (
            <details className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 text-xs">
              <summary className="font-bold text-slate-300 cursor-pointer">📅 지난 WOD 아카이브 보기</summary>
              <div className="mt-3 space-y-2">
                <select
                  value={pastWodDate || pastWods[0]?.date}
                  onChange={(e) => setPastWodDate(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                >
                  {pastWods.map((w) => (
                    <option key={w.date} value={w.date}>{w.date} · {w.workout}</option>
                  ))}
                </select>
                {(() => {
                  const sel = pastWods.find((w) => w.date === (pastWodDate || pastWods[0]?.date));
                  return sel ? (
                    <div className="bg-slate-950 p-3 rounded-xl text-slate-300 whitespace-pre-line">
                      <p className="font-bold text-sky-400 mb-1">{sel.workout}</p>
                      {sel.description}
                    </div>
                  ) : null;
                })()}
              </div>
            </details>
          )}

          <div className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-white">💬 박스 라운지 & 실시간 잡도리</h3>
            {user ? (
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder={`${user.name}님, 오늘 와드 어땠나요? 🔥`}
                  className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white"
                />
                <button
                  type="submit"
                  className="bg-sky-500 text-slate-950 font-extrabold px-4 rounded-xl text-sm active:scale-95"
                >
                  전송
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">💡 로그인하면 박스 멤버들과 응원 메시지를 나눌 수 있습니다.</p>
            )}

            <div className="space-y-2 pt-1">
              {comments
                .map((c, originalIdx) => ({ ...c, originalIdx }))
                .reverse()
                .slice(0, 15)
                .map((c) => (
                  <div
                    key={c.originalIdx}
                    className="bg-slate-900 border border-white/5 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-bold text-sky-400">{c.name}</span>
                        <span className="text-[10px] text-slate-500">{c.date}</span>
                      </div>
                      <p className="text-xs text-slate-200">{c.comment}</p>
                    </div>
                    {user && user.name === c.name && (
                      <button
                        onClick={() => handleDeleteComment(c.originalIdx)}
                        className="text-slate-500 hover:text-rose-400 text-xs p-1"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'timer' && <WodTimer />}

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#0B111E]/95 backdrop-blur-lg border-t border-white/10 pb-safe">
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
          <button
            onClick={() => setActiveTab('record')}
            className={`flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'record' ? 'text-sky-400' : 'text-slate-500'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="text-[10px] font-extrabold">내 기록 · 분석</span>
          </button>
          <button
            onClick={() => setActiveTab('rank')}
            className={`flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'rank' ? 'text-sky-400' : 'text-slate-500'
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-[10px] font-extrabold">박스 랭킹</span>
          </button>
          <button
            onClick={() => setActiveTab('lounge')}
            className={`flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'lounge' ? 'text-sky-400' : 'text-slate-500'
            }`}
          >
            <Flame className="w-5 h-5" />
            <span className="text-[10px] font-extrabold">WOD & 라운지</span>
          </button>
          <button
            onClick={() => setActiveTab('timer')}
            className={`flex flex-col items-center justify-center gap-1 transition ${
              activeTab === 'timer' ? 'text-lime-400' : 'text-slate-500'
            }`}
          >
            <Timer className="w-5 h-5" />
            <span className="text-[10px] font-extrabold">WOD 타이머</span>
          </button>
        </div>
      </nav>

      {showPrModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/15 w-full max-w-md rounded-3xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">⚡ 새 PR 기록 등록</h3>
              <button onClick={() => setShowPrModal(false)} className="text-slate-400 text-sm">닫기</button>
            </div>
            <select
              value={prEx}
              onChange={(e) => {
                setPrEx(e.target.value);
                const last = myBestList.find((b) => b.exercise === e.target.value);
                setPrWeight(last ? String(last.weightNum) : '');
              }}
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-3 text-sm font-bold"
            >
              {EXERCISE_LIST.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
            <input
              type="number"
              inputMode="decimal"
              step="5"
              placeholder="중량 (lbs)"
              value={prWeight}
              onChange={(e) => setPrWeight(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-3 text-sm font-bold"
            />
            <input
              placeholder="메모 (컨디션이나 특이사항, 선택)"
              value={prMemo}
              onChange={(e) => setPrMemo(e.target.value)}
              className="w-full bg-slate-950 border border-white/10 rounded-xl px-3.5 py-3 text-sm"
            />
            <button
              onClick={handleAddPR}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 font-extrabold text-sm text-white"
            >
              💾 PR 기록 저장하기
            </button>
          </div>
        </div>
      )}

      {showSettings && user && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/15 w-full max-w-md rounded-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base">🟢 {user.name}님 · 계정 및 설정</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 text-sm">닫기</button>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-slate-400">🔐 비밀번호 변경</p>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="새 비번"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-1/2 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  placeholder="확인"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-1/2 bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <button
                onClick={async () => {
                  if (!newPw || newPw !== confirmPw) return showToastMsg('비밀번호를 확인해 주세요.');
                  const fixed = newPw.trim().padStart(4, '0');
                  setBusyMsg('비밀번호 변경 중...');
                  const updated = sheet1.map((r) => (r.name === user.name ? { ...r, password: fixed } : r));
                  await fetch('/api/sheets', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'sync_sheet1', records: updated }),
                  });
                  const nextUser = { ...user, password: fixed };
                  setUser(nextUser);
                  localStorage.setItem('like1rm_user', JSON.stringify(nextUser));
                  await fetchAllData(true);
                  setBusyMsg('');
                  setNewPw('');
                  setConfirmPw('');
                  showToastMsg('✅ 비밀번호 변경 완료!');
                }}
                className="w-full py-2 bg-slate-800 rounded-xl text-xs font-bold text-sky-400"
              >
                비밀번호 저장
              </button>
            </div>

            {(user.name === '재효' || user.name === '윤아' || adminKey === '5207') ? (
              <div className="bg-slate-950 p-3.5 rounded-2xl space-y-2.5 border border-sky-500/20">
                <p className="text-xs font-bold text-sky-400">🛠️ 관리자 콘솔 · 오늘의 WOD 공지</p>
                <input
                  placeholder="WOD 타이틀"
                  value={wodTitle}
                  onChange={(e) => setWodTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs"
                />
                <textarea
                  rows={4}
                  placeholder="프로그램 상세"
                  value={wodDesc}
                  onChange={(e) => setWodDesc(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  onClick={async () => {
                    setBusyMsg('WOD 게시 중...');
                    const filtered = wodList.filter((w) => w.date !== todayStr);
                    const nextWod = [...filtered, { date: todayStr, workout: wodTitle, description: wodDesc }];
                    await fetch('/api/sheets', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'sync_wod', records: nextWod }),
                    });
                    await fetchAllData(true);
                    setBusyMsg('');
                    showToastMsg('🔥 오늘의 WOD가 게시되었습니다!');
                  }}
                  className="w-full py-2.5 bg-sky-500 text-slate-950 rounded-xl text-xs font-extrabold"
                >
                  📢 공지 게시하기
                </button>

                {(user.name === '재효' || adminKey === '5207') && (
                  <div className="pt-2 border-t border-white/10 flex gap-2">
                    <select
                      value={resetTarget}
                      onChange={(e) => setResetTarget(e.target.value)}
                      className="flex-1 bg-slate-900 border border-white/10 rounded-xl px-2.5 py-2 text-xs"
                    >
                      <option value="">초기화 대상 선택</option>
                      {userNames.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    <button
                      onClick={async () => {
                        if (!resetTarget) return;
                        setBusyMsg('초기화 중...');
                        const updated = sheet1.map((r) => (r.name === resetTarget ? { ...r, password: '1234' } : r));
                        await fetch('/api/sheets', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'sync_sheet1', records: updated }),
                        });
                        await fetchAllData(true);
                        setBusyMsg('');
                        showToastMsg(`🔑 ${resetTarget}님 '1234'로 초기화 완료`);
                      }}
                      className="px-3 py-2 bg-slate-800 rounded-xl text-xs font-bold text-amber-400"
                    >
                      1234 초기화
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <input
                type="password"
                placeholder="관리자 키 입력"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
              />
            )}

            <button
              onClick={() => {
                setUser(null);
                localStorage.removeItem('like1rm_user');
                setShowSettings(false);
              }}
              className="w-full py-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" /> 로그아웃
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function RecordManageRow({ row, onSave, onDelete }: { row: any; onSave: (w: number) => void; onDelete: () => void }) {
  const [val, setVal] = useState(String(row.weight));
  return (
    <div className="bg-slate-900 border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-bold text-white truncate">{row.exercise}</p>
        <p className="text-[11px] text-slate-500 truncate">{row.date} {row.memo ? `· ${row.memo}` : ''}</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          type="number"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="w-16 bg-slate-950 border border-white/10 rounded-lg px-2 py-1.5 text-xs font-bold text-right"
        />
        <button onClick={() => onSave(parseFloat(val) || 0)} className="p-2 bg-sky-500/20 text-sky-400 rounded-lg">
          <Save className="w-3.5 h-3.5" />
        </button>
        <button onClick={onDelete} className="p-2 bg-rose-500/20 text-rose-400 rounded-lg">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
