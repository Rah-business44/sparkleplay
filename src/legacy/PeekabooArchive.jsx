/**
 * ARCHIVED HISTORICAL GAME: Peekaboo ("hideReveal")
 *
 * Removed from the active SparklePlay game menu during the Modernization Phase,
 * preserved here verbatim from verified multiplayer baseline `baseline-multiplayer-v1`
 * (commit 2eb89f6) for historical reference and potential future restoration.
 */
import React from "react";
import { runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { createPeekabooRound, getPeekabooWinnerLabel } from "../multiplayer";
import { playSound } from "../audio/soundEngine";

export default function PeekabooArchive({
  roomData,
  roomDocRef,
  myPlayerSlot,
  myPlayerId,
  user
}) {
  const peekabooWinnerText = getPeekabooWinnerLabel(
    roomData?.hideReveal,
    roomData?.players
  );

  const handlePeekClick = async (spotId) => {
    if (!roomData?.hideReveal || roomData.hideReveal.gameWon || !roomDocRef) return;
    const localSpot = roomData.hideReveal.hideSpots?.find((s) => s.id === spotId);
    if (!localSpot || localSpot.revealed) return;

    try {
      let foundAnimal = false;
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(roomDocRef);
        const data = snap.data() || {};
        const hr = data.hideReveal;
        if (!hr || hr.gameWon) return;

        const targetSpot = hr.hideSpots?.find((s) => s.id === spotId);
        if (!targetSpot || targetSpot.revealed) return;

        const newSpots = hr.hideSpots.map((s) =>
          s.id === spotId ? { ...s, revealed: true } : s
        );

        if (targetSpot.hasAnimal) {
          foundAnimal = true;
          transaction.update(roomDocRef, {
            "hideReveal.hideSpots": newSpots,
            "hideReveal.gameWon": true,
            "hideReveal.winnerSlot": myPlayerSlot,
            "hideReveal.winnerUid": myPlayerId || user?.uid || null
          });
        } else {
          transaction.update(roomDocRef, {
            "hideReveal.hideSpots": newSpots
          });
        }
      });

      playSound(foundAnimal ? "win" : "click");
    } catch (err) {
      console.error("Peekaboo move failed:", err);
    }
  };

  const resetPeekaboo = async () => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      hideReveal: createPeekabooRound()
    });
  };

  return (
    <div className="flex-1 p-6 flex flex-col items-center justify-center bg-orange-50">
      <h2 className="text-3xl font-black text-orange-600 mb-8 text-center uppercase">
        Find the {roomData?.hideReveal?.targetAnimal}!
      </h2>

      <div className="grid grid-cols-2 gap-6 w-full max-w-sm">
        {roomData?.hideReveal?.hideSpots?.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={s.revealed || roomData?.hideReveal?.gameWon}
            onClick={() => handlePeekClick(s.id)}
            className={`aspect-square rounded-[2rem] text-6xl flex items-center justify-center shadow-xl transition-all ${
              s.revealed ? "bg-white" : "bg-orange-400 active:scale-95"
            }`}
          >
            {s.revealed
              ? s.hasAnimal
                ? roomData.hideReveal.targetAnimal
                : "💨"
              : "❓"}
          </button>
        ))}
      </div>

      {roomData?.hideReveal?.gameWon && (
        <div className="fixed inset-0 z-50 bg-orange-500 flex flex-col items-center justify-center p-6 text-center">
          <div className="text-[8rem] sm:text-[12rem] animate-bounce">
            {roomData.hideReveal.targetAnimal}
          </div>
          <div className="text-white text-2xl font-black mt-4">
            {peekabooWinnerText}
          </div>
          <button
            type="button"
            onClick={resetPeekaboo}
            className="mt-6 px-12 py-6 bg-white text-orange-600 rounded-[2rem] font-black text-2xl shadow-2xl"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
