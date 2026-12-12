import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { soundEngine } from "../audio/soundEngine";

const PREFS_STORAGE_KEY = "sparkleplay:v3:preferences";

const readInitialPreferences = () => {
  let prefersReduced = false;
  if (typeof window !== "undefined" && window.matchMedia) {
    try {
      prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      prefersReduced = false;
    }
  }

  const defaults = {
    sfxEnabled: true,
    musicEnabled: false, // Explicitly OFF by default per user decision
    readAloudEnabled: false,
    calmMode: prefersReduced
  };

  if (typeof window === "undefined") return defaults;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      sfxEnabled: typeof parsed.sfxEnabled === "boolean" ? parsed.sfxEnabled : defaults.sfxEnabled,
      musicEnabled: typeof parsed.musicEnabled === "boolean" ? parsed.musicEnabled : false,
      readAloudEnabled: typeof parsed.readAloudEnabled === "boolean" ? parsed.readAloudEnabled : false,
      calmMode: typeof parsed.calmMode === "boolean" ? parsed.calmMode : defaults.calmMode
    };
  } catch {
    return defaults;
  }
};

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(readInitialPreferences);

  useEffect(() => {
    soundEngine.setSfxEnabled(prefs.sfxEnabled);
  }, [prefs.sfxEnabled]);

  useEffect(() => {
    soundEngine.setMusicEnabled(prefs.musicEnabled);
    return () => {
      soundEngine.stopMusic();
    };
  }, [prefs.musicEnabled]);

  // Unlock Web Audio cleanly on first pointer/key interaction
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockFromGesture();
    };
    window.addEventListener("pointerdown", unlock, { passive: true, once: true });
    window.addEventListener("keydown", unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const toggleSfx = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.sfxEnabled;
      soundEngine.setSfxEnabled(next);
      if (next) soundEngine.play("click");
      return { ...prev, sfxEnabled: next };
    });
  }, []);

  const toggleMusic = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.musicEnabled;
      soundEngine.setMusicEnabled(next);
      if (prev.sfxEnabled) soundEngine.play("click");
      return { ...prev, musicEnabled: next };
    });
  }, []);

  const toggleReadAloud = useCallback(() => {
    setPrefs((prev) => {
      const next = !prev.readAloudEnabled;
      if (!next) soundEngine.stopSpeech();
      if (prev.sfxEnabled) soundEngine.play("click");
      return { ...prev, readAloudEnabled: next };
    });
  }, []);

  const toggleCalmMode = useCallback(() => {
    setPrefs((prev) => {
      if (prev.sfxEnabled) soundEngine.play("click");
      return { ...prev, calmMode: !prev.calmMode };
    });
  }, []);

  const value = useMemo(
    () => ({
      ...prefs,
      toggleSfx,
      toggleMusic,
      toggleReadAloud,
      toggleCalmMode
    }),
    [prefs, toggleSfx, toggleMusic, toggleReadAloud, toggleCalmMode]
  );

  return (
    <PreferencesContext.Provider value={value}>
      <div className={prefs.calmMode ? "calm-mode" : ""}>{children}</div>
    </PreferencesContext.Provider>
  );
}

export const usePreferences = () => {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    return {
      sfxEnabled: true,
      musicEnabled: false,
      readAloudEnabled: false,
      calmMode: false,
      toggleSfx: () => {},
      toggleMusic: () => {},
      toggleReadAloud: () => {},
      toggleCalmMode: () => {}
    };
  }
  return ctx;
};
