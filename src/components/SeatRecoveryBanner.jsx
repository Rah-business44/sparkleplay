import React from "react";

export default function SeatRecoveryBanner({ onTakeSeat }) {
  return (
    <div className="mx-4 mt-3 rounded-3xl bg-amber-50/95 border-2 border-amber-300 p-4 text-center shadow-md">
      <p className="text-sm font-extrabold text-amber-900">
        Both player seats are currently assigned. Reconnecting from another device?
      </p>
      <div className="mt-3 flex gap-2 justify-center">
        <button
          type="button"
          onClick={() => onTakeSeat("player1")}
          className="sp-toy-btn px-4 py-2 rounded-2xl bg-amber-500 border-b-4 border-amber-700 text-white text-xs font-black"
        >
          Take Player 1 Seat
        </button>
        <button
          type="button"
          onClick={() => onTakeSeat("player2")}
          className="sp-toy-btn px-4 py-2 rounded-2xl bg-indigo-600 border-b-4 border-indigo-800 text-white text-xs font-black"
        >
          Take Player 2 Seat
        </button>
      </div>
    </div>
  );
}
