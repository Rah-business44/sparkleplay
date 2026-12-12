import React, { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { arrayUnion, updateDoc } from "firebase/firestore";
import {
  Eraser,
  Sparkles,
  Sticker,
  Undo2,
  Download,
  Dices,
  Paintbrush,
  Pencil
} from "lucide-react";
import {
  DRAW_COLORS,
  DRAW_STAMPS,
  DRAW_TEMPLATES,
  DRAW_PROMPTS
} from "../games";
import { simplifyStrokePoints } from "../multiplayer";
import { playSound } from "../audio/soundEngine";
import { ColoringTemplateOverlay, StampSvg } from "../components/StorybookArt";
import { SparkleBursts, createBurst } from "../components/ParticleLayer";

const BRUSH_SIZES = [
  { id: "sm", label: "Small", width: 4 },
  { id: "md", label: "Medium", width: 8 },
  { id: "lg", label: "Jumbo", width: 15 }
];

const RAINBOW_HUES = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#6366f1",
  "#ec4899"
];

export default function DrawingPadGame({ roomData, roomDocRef, myPlayerSlot }) {
  const [currentColor, setCurrentColor] = useState("#4f46e5");
  const [tool, setTool] = useState("marker"); // marker | crayon | rainbow | stamp
  const [brushSize, setBrushSize] = useState(8);
  const [selectedStamp, setSelectedStamp] = useState(DRAW_STAMPS[0].id);
  const [bursts, setBursts] = useState([]);

  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const currentLine = useRef([]);
  const activeToolRef = useRef({ tool, color: currentColor, width: brushSize });
  const rainbowStepRef = useRef(0);

  const drawingLines = useMemo(
    () => (Array.isArray(roomData?.drawingLines) ? roomData.drawingLines : []),
    [roomData?.drawingLines]
  );
  const drawingStamps = Array.isArray(roomData?.drawingStamps)
    ? roomData.drawingStamps
    : [];
  const templateId = roomData?.drawingTemplate || "blank";
  const promptIdx =
    typeof roomData?.drawingPromptIdx === "number"
      ? roomData.drawingPromptIdx % DRAW_PROMPTS.length
      : 0;
  const activePrompt = DRAW_PROMPTS[promptIdx];

  useEffect(() => {
    activeToolRef.current = { tool, color: currentColor, width: brushSize };
  }, [tool, currentColor, brushSize]);

  // Lock page scroll while in Drawing Pad
  useEffect(() => {
    const originalHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const originalBodyOverscroll = document.body.style.overscrollBehavior;
    const originalBodyOverflow = document.body.style.overflow;
    const originalBodyTouchAction = document.body.style.touchAction;

    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    return () => {
      document.documentElement.style.overscrollBehavior = originalHtmlOverscroll;
      document.body.style.overscrollBehavior = originalBodyOverscroll;
      document.body.style.overflow = originalBodyOverflow;
      document.body.style.touchAction = originalBodyTouchAction;
    };
  }, []);

  const spawnBurst = (x, y) => {
    const b = createBurst(x, y, ["✦", "★", "✨"]);
    setBursts((prev) => [...prev.slice(-4), b]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== b.id));
    }, 650);
  };

  const renderStroke = useCallback((ctx, line, rect) => {
    const points = line.points;
    if (!points || points.length === 0) return;

    const lineWidth = line.width || 6;
    const style = line.style || "marker";

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = lineWidth;

    if (style === "crayon") {
      ctx.globalAlpha = 0.68;
      ctx.setLineDash([lineWidth * 0.7, lineWidth * 0.25]);
    }

    if (style === "rainbow") {
      for (let i = 1; i < points.length; i += 1) {
        const p0 = points[i - 1];
        const p1 = points[i];
        ctx.beginPath();
        ctx.strokeStyle = RAINBOW_HUES[i % RAINBOW_HUES.length];
        ctx.moveTo((p0.x / 100) * rect.width, (p0.y / 100) * rect.height);
        ctx.lineTo((p1.x / 100) * rect.width, (p1.y / 100) * rect.height);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.strokeStyle = line.color || "#4f46e5";
    const firstX = (points[0].x / 100) * rect.width;
    const firstY = (points[0].y / 100) * rect.height;
    ctx.moveTo(firstX, firstY);

    if (points.length === 1) {
      ctx.lineTo(firstX + 0.1, firstY + 0.1);
    } else {
      for (let i = 1; i < points.length; i += 1) {
        ctx.lineTo(
          (points[i].x / 100) * rect.width,
          (points[i].y / 100) * rect.height
        );
      }
    }
    ctx.stroke();
    ctx.restore();
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const redrawAllLines = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;

      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      drawingLines.forEach((line) => renderStroke(ctx, line, rect));

      if (isDrawing.current && currentLine.current.length > 0) {
        renderStroke(
          ctx,
          {
            color: activeToolRef.current.color,
            width: activeToolRef.current.width,
            style: activeToolRef.current.tool,
            points: currentLine.current
          },
          rect
        );
      }
    };

    redrawAllLines();

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => redrawAllLines())
        : null;
    if (resizeObserver) resizeObserver.observe(canvas);
    window.addEventListener("resize", redrawAllLines);

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", redrawAllLines);
    };
  }, [drawingLines, renderStroke]);

  const placeStampAt = async (xPct, yPct, clientX, clientY) => {
    if (!roomDocRef) return;
    playSound("stamp");
    spawnBurst(clientX, clientY);
    try {
      await updateDoc(roomDocRef, {
        drawingStamps: arrayUnion({
          id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          stampId: selectedStamp,
          x: Math.round(xPct * 10) / 10,
          y: Math.round(yPct * 10) / 10,
          by: myPlayerSlot || "guest"
        })
      });
    } catch (err) {
      console.error("Stamp placement failed:", err);
    }
  };

  const handleDrawStart = (e) => {
    if (!canvasRef.current) return;
    if (e.cancelable) e.preventDefault();

    const rect = canvasRef.current.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;

    if (tool === "stamp") {
      placeStampAt(x, y, touch.clientX, touch.clientY);
      return;
    }

    isDrawing.current = true;
    currentLine.current = [{ x, y }];

    const ctx = canvasRef.current.getContext("2d");
    renderStroke(
      ctx,
      { color: currentColor, width: brushSize, style: tool, points: currentLine.current },
      rect
    );
  };

  const handleDrawMove = (e) => {
    if (!isDrawing.current || !canvasRef.current || tool === "stamp") return;
    if (e.cancelable) e.preventDefault();

    const rect = canvasRef.current.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;

    currentLine.current.push({ x, y });
    const ctx = canvasRef.current.getContext("2d");
    const p1 = currentLine.current[currentLine.current.length - 2];
    if (!p1) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = brushSize;

    if (tool === "crayon") {
      ctx.globalAlpha = 0.68;
      ctx.setLineDash([brushSize * 0.7, brushSize * 0.25]);
    }
    if (tool === "rainbow") {
      rainbowStepRef.current += 1;
      ctx.strokeStyle = RAINBOW_HUES[rainbowStepRef.current % RAINBOW_HUES.length];
      if (rainbowStepRef.current % 10 === 0) {
        spawnBurst(touch.clientX, touch.clientY);
      }
    } else {
      ctx.strokeStyle = currentColor;
    }

    ctx.beginPath();
    ctx.moveTo((p1.x / 100) * rect.width, (p1.y / 100) * rect.height);
    ctx.lineTo((x / 100) * rect.width, (y / 100) * rect.height);
    ctx.stroke();
    ctx.restore();
  };

  const handleDrawEnd = async () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;

    const simplified = simplifyStrokePoints(currentLine.current);
    currentLine.current = [];

    if (simplified.length > 1 && roomDocRef) {
      try {
        await updateDoc(roomDocRef, {
          drawingLines: arrayUnion({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            color: currentColor,
            width: brushSize,
            style: tool,
            by: myPlayerSlot || "guest",
            points: simplified
          })
        });
      } catch (err) {
        console.error("Drawing stroke save failed:", err);
      }
    }
  };

  const handleClear = async () => {
    if (!roomDocRef) return;
    playSound("click");
    await updateDoc(roomDocRef, {
      drawingLines: [],
      drawingStamps: []
    });
  };

  const handleUndo = async () => {
    if (!roomDocRef) return;
    playSound("click");
    if (drawingLines.length > 0) {
      await updateDoc(roomDocRef, {
        drawingLines: drawingLines.slice(0, -1)
      });
    } else if (drawingStamps.length > 0) {
      await updateDoc(roomDocRef, {
        drawingStamps: drawingStamps.slice(0, -1)
      });
    }
  };

  const handleCycleTemplate = async (nextTemplateId) => {
    if (!roomDocRef) return;
    playSound("pageTurn");
    await updateDoc(roomDocRef, {
      drawingTemplate: nextTemplateId
    });
  };

  const handleNextPrompt = async () => {
    if (!roomDocRef) return;
    playSound("sparkle");
    await updateDoc(roomDocRef, {
      drawingPromptIdx: (promptIdx + 1) % DRAW_PROMPTS.length
    });
  };

  const handleSavePng = () => {
    if (!canvasRef.current) return;
    playSound("cheer");
    try {
      const link = document.createElement("a");
      link.download = "sparkleplay-artwork.png";
      link.href = canvasRef.current.toDataURL("image/png");
      link.click();
    } catch {
      // Ignore in restricted environments
    }
  };

  return (
    <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden overscroll-none">
      {/* Sunlit Wooden Craft Workshop Background */}
      <img
        src="/assets/backgrounds/art_studio.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
      />
      <SparkleBursts bursts={bursts} />

      {/* Collaborative Creative Prompt Strip + Coloring Template Picker */}
      <div className="relative z-10 shrink-0 px-3 pt-2 pb-1.5 flex flex-wrap items-center justify-between gap-2 bg-amber-50/90 border-b border-amber-200">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleNextPrompt}
            aria-label="New drawing idea"
            className="sp-toy-btn shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-400 border-b-2 border-amber-600 text-amber-950 text-xs font-black flex items-center gap-1"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>Idea</span>
          </button>
          <span className="text-xs sm:text-sm font-extrabold text-slate-700 truncate">
            {activePrompt}
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {DRAW_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleCycleTemplate(tpl.id)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-black border transition-all ${
                templateId === tpl.id
                  ? "bg-sky-600 text-white border-sky-700 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200"
              }`}
            >
              {tpl.icon} {tpl.shortLabel || tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sketchbook Canvas Frame */}
      <div className="relative z-10 flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden overscroll-none">
        <div
          className="relative flex-1 min-h-0 rounded-[1.75rem] bg-white shadow-xl border-4 border-amber-200 overflow-hidden overscroll-none"
          style={{ touchAction: "none" }}
        >
          <ColoringTemplateOverlay templateId={templateId} />

          <canvas
            ref={canvasRef}
            data-testid="drawing-canvas"
            className="absolute inset-0 w-full h-full block z-10"
            style={{ touchAction: "none" }}
            onMouseDown={handleDrawStart}
            onMouseMove={handleDrawMove}
            onMouseUp={handleDrawEnd}
            onMouseLeave={handleDrawEnd}
            onTouchStart={handleDrawStart}
            onTouchMove={handleDrawMove}
            onTouchEnd={handleDrawEnd}
            onTouchCancel={handleDrawEnd}
          />

          {/* Shared Animated Sticker Stamps Layer */}
          <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            {drawingStamps.map((st) => {
              const def = DRAW_STAMPS.find((d) => d.id === st.stampId) || DRAW_STAMPS[0];
              return (
                <div
                  key={st.id}
                  data-testid="placed-stamp"
                  className="absolute -translate-x-1/2 -translate-y-1/2 sp-animate-pop-in"
                  style={{ left: `${st.x}%`, top: `${st.y}%` }}
                >
                  {def.img ? (
                    <img
                      src={def.img}
                      alt={def.label}
                      className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-md"
                    />
                  ) : (
                    <StampSvg type={def.svgType} className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-md" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tactile Art Studio Dock */}
      <div className="relative z-20 shrink-0 bg-white/95 backdrop-blur-md border-t-2 border-amber-200 p-2.5 sm:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.06)]">
        {/* Tool Modes + Brush Sizes */}
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
          <div className="flex items-center gap-1.5 shrink-0">
            {[
              { id: "marker", label: "Marker", icon: Paintbrush },
              { id: "crayon", label: "Crayon", icon: Pencil },
              { id: "rainbow", label: "Magic", icon: Sparkles },
              { id: "stamp", label: "Stamps", icon: Sticker }
            ].map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    playSound("click");
                    setTool(t.id);
                  }}
                  className={`sp-toy-btn px-3 py-2 rounded-2xl text-xs font-black flex items-center gap-1 border-b-4 ${
                    active
                      ? "bg-indigo-600 border-indigo-800 text-white shadow"
                      : "bg-slate-100 border-slate-200 text-slate-700"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {tool !== "stamp" && (
            <div className="flex items-center gap-1.5 shrink-0">
              {BRUSH_SIZES.map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  aria-label={`${sz.label} brush`}
                  onClick={() => {
                    playSound("click");
                    setBrushSize(sz.width);
                  }}
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 ${
                    brushSize === sz.width
                      ? "bg-amber-100 border-amber-500"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <span
                    className="rounded-full bg-slate-800 block"
                    style={{ width: `${sz.width + 4}px`, height: `${sz.width + 4}px` }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Color Swatches OR Sticker Tray + Action Buttons */}
        <div className="flex items-center justify-between gap-2">
          {tool === "stamp" ? (
            <div className="flex gap-1.5 overflow-x-auto py-0.5 flex-1">
              {DRAW_STAMPS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-label={`Stamp ${st.label}`}
                  onClick={() => {
                    playSound("click");
                    setSelectedStamp(st.id);
                  }}
                  className={`shrink-0 w-12 h-12 rounded-2xl p-1 border-2 flex items-center justify-center transition-transform ${
                    selectedStamp === st.id
                      ? "bg-amber-100 border-amber-500 scale-105 shadow"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  {st.img ? (
                    <img src={st.img} alt={st.label} className="w-9 h-9 object-contain" />
                  ) : (
                    <StampSvg type={st.svgType} className="w-9 h-9" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex gap-2 overflow-x-auto py-0.5 flex-1">
              {DRAW_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => {
                    playSound("click");
                    setCurrentColor(c);
                    if (tool === "rainbow") setTool("marker");
                  }}
                  className={`shrink-0 w-10 h-10 rounded-full shadow-md border-2 transition-transform ${
                    currentColor === c && tool !== "rainbow"
                      ? "scale-110 border-slate-800 ring-2 ring-amber-300"
                      : "border-slate-200"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Undo"
              onClick={handleUndo}
              disabled={drawingLines.length === 0 && drawingStamps.length === 0}
              className="sp-toy-btn p-2.5 rounded-2xl bg-slate-100 border-b-4 border-slate-300 text-slate-700 disabled:opacity-40"
            >
              <Undo2 className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Save artwork"
              onClick={handleSavePng}
              className="sp-toy-btn p-2.5 rounded-2xl bg-emerald-100 border-b-4 border-emerald-300 text-emerald-700"
            >
              <Download className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="sp-toy-btn px-3.5 py-2.5 bg-red-100 border-b-4 border-red-300 text-red-600 rounded-2xl flex items-center gap-1.5 font-black text-sm"
            >
              <Eraser className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
