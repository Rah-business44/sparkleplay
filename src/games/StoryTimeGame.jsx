import React, { useEffect, useState, useRef } from "react";
import { runTransaction, updateDoc, increment } from "firebase/firestore";
import { ArrowLeft, ArrowRight, BookOpen, Volume2, VolumeX, Sparkles, X } from "lucide-react";
import { db } from "../firebase";
import { STORIES } from "../games";
import { createStoryTimeRound, getStoryTimeState } from "../multiplayer";
import { soundEngine, playSound } from "../audio/soundEngine";
import { usePreferences } from "../context/PreferencesContext";
import { AmbientLayer, SparkleBursts, createBurst } from "../components/ParticleLayer";
import { StorySceneStage } from "../components/StorybookArt";

export default function StoryTimeGame({ roomData, roomDocRef, roomDataRef, onGoMenu }) {
  const [bookshelfOpen, setBookshelfOpen] = useState(false);
  const [reactPulse, setReactPulse] = useState(false);
  const [bursts, setBursts] = useState([]);
  const lastSparkleWriteRef = useRef(0);

  const { readAloudEnabled, toggleReadAloud } = usePreferences();

  const { storyIdx, storyPage: currentPageIndex, story, storyObj, sparkles } =
    getStoryTimeState(roomData);
  const page = story[currentPageIndex] || story[0];
  const isLastPage = currentPageIndex === story.length - 1;
  const isDarkPage = Boolean(page?.dark);

  // Optional Read-Aloud narration when toggled on
  useEffect(() => {
    if (readAloudEnabled && page?.text) {
      soundEngine.speakText(page.text);
    }
    return () => {
      soundEngine.stopSpeech();
    };
  }, [readAloudEnabled, storyIdx, currentPageIndex, page?.text]);

  const handleStoryTimePage = async (delta) => {
    if (!roomDocRef) return;
    playSound("pageTurn");
    try {
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        const state = getStoryTimeState(data);
        const nextPage = Math.max(
          0,
          Math.min(state.story.length - 1, state.storyPage + delta)
        );
        if (nextPage === state.storyPage) return;

        transaction.update(roomDocRef, {
          storyTime: {
            storyIdx: state.storyIdx,
            storyPage: nextPage,
            sparkles: state.sparkles
          },
          storyIdx: state.storyIdx,
          storyPage: nextPage
        });
      });
    } catch (err) {
      console.error("Story page update failed:", err);
    }
  };

  const handleSelectBook = async (nextIdx) => {
    if (!roomDocRef) return;
    playSound("curtain");
    setBookshelfOpen(false);
    await updateDoc(roomDocRef, {
      storyTime: {
        storyIdx: nextIdx,
        storyPage: 0,
        sparkles: 0
      },
      storyIdx: nextIdx,
      storyPage: 0
    });
  };

  const handleNewStoryTime = async () => {
    if (!roomDocRef) return;
    playSound("curtain");
    const currentIdx = getStoryTimeState(roomDataRef.current).storyIdx;
    const nextRound = createStoryTimeRound(currentIdx);
    await updateDoc(roomDocRef, {
      storyTime: nextRound,
      storyIdx: nextRound.storyIdx,
      storyPage: nextRound.storyPage
    });
  };

  const handleTapScene = (e) => {
    playSound(page?.tapSound || storyObj.tapSound || "sparkle");
    setReactPulse(true);
    setTimeout(() => setReactPulse(false), 380);

    if (e && e.clientX) {
      const b = createBurst(e.clientX, e.clientY, ["✨", "⭐", page?.emoji || "★"]);
      setBursts((prev) => [...prev.slice(-4), b]);
      setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== b.id));
      }, 700);
    }

    // Lightly throttled shared sparkle counter so both players enjoy discovering magic together!
    const now = Date.now();
    if (roomDocRef && now - lastSparkleWriteRef.current > 800) {
      lastSparkleWriteRef.current = now;
      updateDoc(roomDocRef, {
        "storyTime.sparkles": increment(1)
      }).catch(() => {});
    }
  };

  return (
    <div
      className={`relative flex-1 flex flex-col transition-colors duration-700 overflow-hidden ${page.color}`}
    >
      <AmbientLayer mode={storyObj.ambient || "sparkles"} />
      <SparkleBursts bursts={bursts} />

      {/* Top Story Bar: Bookshelf Picker, Shared Sparkles & Read-Aloud Toggle */}
      <div className="relative z-20 max-w-3xl w-full mx-auto px-4 pt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playSound("click");
            setBookshelfOpen(true);
          }}
          className="sp-toy-btn px-3.5 py-2 rounded-2xl bg-white/90 border-b-4 border-amber-300 text-amber-900 text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-md"
        >
          <BookOpen className="w-4 h-4 text-amber-600" />
          <span>Bookshelf ({STORIES.length})</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-full bg-white/85 text-amber-700 text-xs font-black shadow-sm flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{sparkles} Sparkles</span>
          </div>

          <button
            type="button"
            onClick={toggleReadAloud}
            aria-label={readAloudEnabled ? "Turn off read aloud" : "Turn on read aloud"}
            className={`sp-toy-btn px-3 py-2 rounded-2xl text-xs font-black border-b-4 flex items-center gap-1 shadow-sm ${
              readAloudEnabled
                ? "bg-indigo-600 border-indigo-800 text-white"
                : "bg-white/90 border-slate-200 text-slate-700"
            }`}
          >
            {readAloudEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>Read Aloud</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Picture-Book Page */}
      <div
        key={`${storyIdx}-${currentPageIndex}`}
        className="relative z-10 flex-1 max-w-3xl w-full mx-auto flex flex-col items-center justify-center p-4 sm:p-6 text-center sp-animate-page"
      >
        <StorySceneStage
          storyId={storyObj.id}
          page={page}
          reactPulse={reactPulse}
          onTapScene={handleTapScene}
        />

        <div
          className={`mt-5 rounded-[2rem] px-6 py-4 sm:px-8 sm:py-5 max-w-2xl shadow-lg border-2 ${
            isDarkPage
              ? "bg-slate-900/75 border-indigo-400/50 text-white"
              : "bg-white/90 border-white text-slate-800"
          }`}
        >
          <h2 className="font-display text-2xl sm:text-4xl font-bold leading-snug">
            {page.text}
          </h2>

          {page.prompt && (
            <p
              className={`mt-2.5 inline-block px-3.5 py-1 rounded-full text-xs sm:text-sm font-extrabold ${
                isDarkPage
                  ? "bg-indigo-800/80 text-amber-200"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              💬 {page.prompt}
            </p>
          )}
        </div>

        {/* Page Indicator Dots */}
        <div className="mt-4 flex items-center gap-2">
          {story.map((_, idx) => (
            <span
              key={idx}
              className={`h-2.5 rounded-full transition-all ${
                idx === currentPageIndex
                  ? "w-7 bg-indigo-500"
                  : isDarkPage
                  ? "w-2.5 bg-white/30"
                  : "w-2.5 bg-slate-300"
              }`}
            />
          ))}
          <span
            className={`ml-2 text-xs font-extrabold uppercase tracking-wider ${
              isDarkPage ? "text-slate-300" : "text-slate-500"
            }`}
          >
            Page {currentPageIndex + 1} of {story.length}
          </span>
        </div>
      </div>

      {/* Tactile Page Navigation Bar */}
      <div className="relative z-20 max-w-3xl w-full mx-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex gap-3 sm:gap-4">
        <button
          type="button"
          aria-label="Previous page"
          disabled={currentPageIndex === 0}
          onClick={() => handleStoryTimePage(-1)}
          className={`sp-toy-btn flex-1 py-4 sm:py-5 rounded-3xl border-b-4 ${
            currentPageIndex === 0
              ? "bg-white/30 border-transparent text-slate-300"
              : "bg-white/90 border-slate-200 text-slate-700 shadow-lg"
          }`}
        >
          <ArrowLeft className="mx-auto w-8 h-8" />
        </button>

        {isLastPage ? (
          <>
            <button
              type="button"
              onClick={handleNewStoryTime}
              className="sp-toy-btn flex-1 py-4 sm:py-5 bg-gradient-to-b from-indigo-500 to-purple-600 border-b-4 border-purple-800 text-white rounded-3xl font-display font-bold uppercase text-base sm:text-lg shadow-lg"
            >
              New Story
            </button>
            <button
              type="button"
              onClick={onGoMenu}
              className="sp-toy-btn flex-1 py-4 sm:py-5 bg-gradient-to-b from-emerald-400 to-green-600 border-b-4 border-green-800 text-white rounded-3xl font-display font-bold uppercase text-base sm:text-lg shadow-lg"
            >
              Done
            </button>
          </>
        ) : (
          <button
            type="button"
            aria-label="Next page"
            onClick={() => handleStoryTimePage(1)}
            className="sp-toy-btn flex-1 py-4 sm:py-5 bg-gradient-to-b from-indigo-500 to-purple-600 border-b-4 border-purple-800 text-white rounded-3xl shadow-lg"
          >
            <ArrowRight className="mx-auto w-8 h-8" />
          </button>
        )}
      </div>

      {/* Visual Bookshelf Picker Modal */}
      {bookshelfOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-amber-50 rounded-[2.5rem] border-4 border-white shadow-2xl max-w-lg w-full max-h-[82dvh] flex flex-col overflow-hidden sp-animate-pop-in">
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-amber-200">
              <h3 className="font-display text-2xl font-bold text-amber-800">
                Choose a Storybook
              </h3>
              <button
                type="button"
                aria-label="Close bookshelf"
                onClick={() => setBookshelfOpen(false)}
                className="p-2 rounded-full bg-slate-100 text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-2 gap-3 overflow-y-auto">
              {STORIES.map((book, idx) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => handleSelectBook(idx)}
                  className={`sp-toy-btn p-4 rounded-3xl border-2 border-b-4 text-left flex flex-col items-center text-center ${
                    idx === storyIdx
                      ? "bg-indigo-600 border-indigo-800 text-white shadow-md"
                      : "bg-white border-amber-200 text-slate-800 shadow-sm"
                  }`}
                >
                  <span className="text-4xl mb-1">{book.badge}</span>
                  <span className="font-display font-bold text-sm leading-tight">
                    {book.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
