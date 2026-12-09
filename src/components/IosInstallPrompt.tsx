"use client";

import { useEffect, useState } from "react";

export default function IosInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator && Boolean((window.navigator as unknown as { standalone?: boolean }).standalone));
    const dismissed = sessionStorage.getItem("ios_install_dismissed");

    if (isIos && !isStandalone && !dismissed) {
      setShowPrompt(true);
    }
  }, []);

  if (!showPrompt) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "16px",
        left: "16px",
        right: "16px",
        zIndex: 9999,
        backgroundColor: "#111827",
        border: "1px solid rgba(56, 189, 248, 0.45)",
        borderRadius: "14px",
        padding: "14px 16px",
        boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
        color: "#F8FAFC",
        fontSize: "13px",
        lineHeight: 1.5,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
        <strong style={{ color: "#38BDF8", fontSize: "14px" }}>⚡ LIKE 1RM 앱으로 설치하기</strong>
        <button
          onClick={() => {
            sessionStorage.setItem("ios_install_dismissed", "1");
            setShowPrompt(false);
          }}
          style={{
            background: "transparent",
            border: "none",
            color: "#94A3B8",
            fontSize: "16px",
            cursor: "pointer",
            padding: "0 4px",
          }}
          aria-label="닫기"
        >
          ✕
        </button>
      </div>
      <div style={{ color: "#CBD5E1" }}>
        하단 <b>공유 버튼(□↑)</b>을 누른 뒤 <b>&apos;홈 화면에 추가&apos;</b>를 선택하면 전체 화면 앱으로 설치됩니다.
      </div>
    </div>
  );
}