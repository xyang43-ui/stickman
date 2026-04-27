"use client";

import { useEffect, useRef } from "react";

// Plays /audio/intro.mp3 immediately (best-effort) and every 30s thereafter.
// If autoplay is blocked by the browser, it retries on first user gesture.
export default function IntroAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    const el = new Audio("/audio/intro.mp3");
    el.preload = "auto";
    el.loop = false;
    // @ts-ignore playsInline not in all TS lib targets
    el.playsInline = true;
    el.crossOrigin = "anonymous";
    audioRef.current = el;

    const tryPlay = async () => {
      try {
        el.currentTime = 0;
        await el.play();
      } catch {
        // Autoplay might be blocked; we'll retry on user interaction
      }
    };

    // Best-effort immediate play, then every 30s
    void tryPlay();
    intervalRef.current = window.setInterval(() => {
      void tryPlay();
    }, 30_000) as unknown as number;

    // When tab becomes active again, try to play once
    const onVisibility = () => {
      if (!document.hidden) void tryPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Fallback unlock on first gesture
    const unlock = async () => {
      await tryPlay();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    window.addEventListener("touchstart", unlock, { passive: true });

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
      try {
        el.pause();
      } catch {}
      audioRef.current = null;
    };
  }, []);

  return null;
}

