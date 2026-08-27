"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { ArrowUUpLeft, Confetti, X } from "@phosphor-icons/react";
import {
  SPIN_MS,
  labelFor,
  labelLayout,
  pickIndex,
  randomJitter,
  sliceAngle,
  sliceCenter,
  sliceColor,
  slicePath,
  spinTarget,
} from "@/lib/dibattitino-wheel";
import {
  extractTopicAction,
  restoreTopicAction,
} from "@/app/(app)/dibattitino/actions";

export type WheelTopic = { id: string; text: string };

const SIZE = 400;
const CENTER = SIZE / 2;
const RADIUS = 190;
const HUB = 58;

/** Vibrazione breve sul telefono (dove c'è); altrove è un no-op. */
function buzz(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // niente feedback aptico: non è un errore
    }
  }
}

/** La ruota di Dibattitino: si tocca, gira, e l'argomento su cui si ferma esce
 *  dalla ruota (finisce fra gli estratti). */
export function DebateWheel({ topics }: { topics: WheelTopic[] }) {
  const router = useRouter();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<WheelTopic | null>(null);
  const [refreshing, startRefresh] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const count = topics.length;
  const angle = sliceAngle(count);
  const busy = spinning || refreshing;

  const spin = useCallback(() => {
    if (busy || count === 0) return;
    const index = pickIndex(count);
    const topic = topics[index];

    setResult(null);
    setSpinning(true);
    setRotation((r) => spinTarget(r, index, count, { jitter: randomJitter() }));
    buzz(15);

    // L'estrazione parte subito, in parallelo all'animazione: quando la ruota si
    // ferma il server ha già deciso se la girata vale (potrebbe averlo estratto
    // qualcun altro da un altro telefono).
    const extraction = extractTopicAction(topic.id);
    timer.current = setTimeout(async () => {
      const res = await extraction;
      setSpinning(false);
      if (!res.ok) {
        toast.error(res.error ?? "Estrazione non riuscita");
        startRefresh(() => router.refresh());
        return;
      }
      setResult(topic);
      buzz([25, 60, 25]);
      startRefresh(() => router.refresh());
    }, SPIN_MS);
  }, [busy, count, router, topics]);

  const undo = useCallback(async () => {
    if (!result) return;
    const res = await restoreTopicAction(result.id);
    if (!res.ok) {
      toast.error(res.error ?? "Non è stato possibile rimetterlo nella ruota");
      return;
    }
    toast.success("Rimesso nella ruota");
    setResult(null);
    startRefresh(() => router.refresh());
  }, [result, router]);

  useEffect(() => {
    if (!result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setResult(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result]);

  const layout = labelLayout(count);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative aspect-square w-full max-w-[min(86vw,26rem)]">
        {/* Lancetta: ferma in alto, indica lo spicchio vincente */}
        <div className="pointer-events-none absolute left-1/2 top-[-2px] z-20 -translate-x-1/2">
          <div className="h-0 w-0 border-x-[13px] border-t-[22px] border-x-transparent border-t-ink drop-shadow-[0_2px_3px_rgba(26,24,19,0.25)]" />
        </div>

        <button
          type="button"
          onClick={spin}
          disabled={busy || count === 0}
          aria-label={count === 0 ? "Ruota vuota" : "Gira la ruota"}
          className="group relative block h-full w-full rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ink/20 disabled:cursor-not-allowed"
        >
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="h-full w-full drop-shadow-[0_6px_20px_rgba(26,24,19,0.10)]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: `transform ${SPIN_MS}ms cubic-bezier(0.16, 0.84, 0.24, 1)`,
            }}
          >
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS + 6}
              style={{ fill: "var(--color-paper)", stroke: "var(--color-border)" }}
              strokeWidth={2}
            />
            {count === 0 ? (
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                style={{ fill: "var(--color-secondary)" }}
              />
            ) : (
              topics.map((topic, i) => {
                const start = i * angle;
                const color = sliceColor(i, count);
                const mid = sliceCenter(i, count);
                const tangential = layout?.mode === "tangential";
                return (
                  <g key={topic.id}>
                    <path
                      d={slicePath(CENTER, CENTER, RADIUS, start, start + angle)}
                      style={{
                        fill: `var(--color-${color})`,
                        stroke: "var(--color-paper)",
                      }}
                      strokeWidth={count > 1 ? 2 : 0}
                    />
                    {layout && (
                      <text
                        x={tangential ? CENTER : CENTER + RADIUS - 18}
                        y={tangential ? CENTER - RADIUS + 30 : CENTER}
                        textAnchor={tangential ? "middle" : "end"}
                        dominantBaseline="middle"
                        transform={`rotate(${tangential ? mid : mid - 90} ${CENTER} ${CENTER})`}
                        style={{ fill: `var(--color-${color}-ink)` }}
                        fontSize={layout.fontSize}
                        fontWeight={600}
                      >
                        {labelFor(topic.text, count)}
                      </text>
                    )}
                  </g>
                );
              })
            )}
          </svg>

          {/* Mozzo: è il bersaglio grande da toccare col pollice */}
          <span
            className={`absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ink font-heading text-paper shadow-[0_6px_18px_rgba(26,24,19,0.28)] transition-transform ${
              busy ? "scale-95" : "group-active:scale-95"
            }`}
            style={{ width: `${(HUB * 2 * 100) / SIZE}%`, height: `${(HUB * 2 * 100) / SIZE}%` }}
          >
            <span className="text-base leading-none tracking-wide">
              {count === 0 ? "vuota" : spinning ? "…" : "Gira"}
            </span>
          </span>
        </button>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        {count === 0
          ? "Nessun argomento nella ruota."
          : spinning
            ? "Sta girando…"
            : `Tocca la ruota — ${count} ${count === 1 ? "argomento" : "argomenti"} in gioco.`}
      </p>

      <AnimatePresence>
        {result && (
          <motion.div
            key="result"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-sm"
            onClick={() => setResult(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Argomento estratto"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl border border-border bg-paper p-6 text-center shadow-[0_24px_60px_rgba(26,24,19,0.28)]"
            >
              <button
                type="button"
                onClick={() => setResult(null)}
                aria-label="Chiudi"
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-paper text-ink/60 active:scale-95"
              >
                <X size={16} />
              </button>

              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-butter text-butter-ink">
                <Confetti size={22} weight="fill" />
              </span>
              <p className="mt-3 text-xs uppercase tracking-wide text-muted-foreground">
                Si dibatte su
              </p>
              <p className="mt-1 font-heading text-2xl leading-snug text-ink">
                {result.text}
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    // La ruota si è già aggiornata: la prossima girata parte da lì.
                  }}
                  className="w-full rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground active:scale-[0.98]"
                >
                  Continua
                </button>
                <button
                  type="button"
                  onClick={undo}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-sm text-ink/70 active:scale-[0.98]"
                >
                  <ArrowUUpLeft size={15} /> Rimettilo nella ruota
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
