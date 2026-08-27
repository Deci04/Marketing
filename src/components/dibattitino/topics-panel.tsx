"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowCounterClockwise, ArrowUUpLeft, Plus, Trash } from "@phosphor-icons/react";
import { TOPIC_MAX_LENGTH, sliceColor } from "@/lib/dibattitino-wheel";
import {
  addTopicsAction,
  deleteTopicAction,
  restoreAllTopicsAction,
  restoreTopicAction,
} from "@/app/(app)/dibattitino/actions";

export type PanelTopic = { id: string; text: string };

/** Aggiunta argomenti + le due liste (nella ruota / già estratti). */
export function TopicsPanel({
  inWheel,
  extracted,
}: {
  inWheel: PanelTopic[];
  extracted: PanelTopic[];
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  async function add() {
    const raw = text.trim();
    if (!raw || pending) return;
    const res = await addTopicsAction(raw);
    if (!res.ok) {
      toast.error(res.error ?? "Non aggiunto");
      return;
    }
    toast.success(
      res.added === 1 ? "Argomento aggiunto" : `${res.added} argomenti aggiunti`
    );
    setText("");
    inputRef.current?.focus();
    startTransition(() => router.refresh());
  }

  async function restore(id: string) {
    const res = await restoreTopicAction(id);
    if (!res.ok) return toast.error(res.error ?? "Non riuscito");
    toast.success("Rimesso nella ruota");
    startTransition(() => router.refresh());
  }

  async function remove(id: string) {
    const res = await deleteTopicAction(id);
    if (!res.ok) return toast.error(res.error ?? "Non riuscito");
    toast.success("Argomento eliminato");
    startTransition(() => router.refresh());
  }

  async function restoreAll() {
    const res = await restoreAllTopicsAction();
    if (!res.ok) return toast.error(res.error ?? "Non riuscito");
    toast.success("Tutti gli argomenti sono tornati nella ruota");
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(26,24,19,0.04)]">
        <label htmlFor="nuovo-argomento" className="text-sm font-semibold text-ink">
          Aggiungi argomenti
        </label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Una riga = un argomento, così puoi incollarne una lista intera.
        </p>
        <textarea
          id="nuovo-argomento"
          ref={inputRef}
          rows={2}
          value={text}
          maxLength={TOPIC_MAX_LENGTH * 20}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void add();
            }
          }}
          placeholder={"Es. I social fanno male ai ragazzi\nSi può ancora vivere senza auto"}
          className="mt-2 w-full resize-y rounded-[12px] border border-border bg-secondary/70 px-3.5 py-2.5 text-base outline-none focus:border-ink/30 focus:bg-paper"
        />
        <button
          type="button"
          onClick={add}
          disabled={!text.trim() || pending}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground active:scale-[0.98] disabled:opacity-50 sm:w-auto sm:py-2.5"
        >
          <Plus size={15} weight="bold" /> Aggiungi alla ruota
        </button>
      </section>

      <section className="rounded-3xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(26,24,19,0.04)]">
        <h2 className="text-lg">Nella ruota · {inWheel.length}</h2>
        {inWheel.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            La ruota è vuota: aggiungi un argomento qui sopra
            {extracted.length > 0 ? " oppure ricomincia il giro." : "."}
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {inWheel.map((topic, i) => {
              const color = sliceColor(i, inWheel.length);
              return (
                <li
                  key={topic.id}
                  className="inline-flex max-w-full items-center gap-2 rounded-full py-1.5 pl-3 pr-1.5 text-sm"
                  style={{
                    backgroundColor: `var(--color-${color})`,
                    color: `var(--color-${color}-ink)`,
                  }}
                >
                  <span className="truncate">{topic.text}</span>
                  <button
                    type="button"
                    onClick={() => remove(topic.id)}
                    aria-label={`Elimina ${topic.text}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper/60 active:scale-95"
                  >
                    <Trash size={13} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {extracted.length > 0 && (
        <section className="rounded-3xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(26,24,19,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg">Già usciti · {extracted.length}</h2>
            <button
              type="button"
              onClick={restoreAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm text-ink/70 active:scale-[0.98]"
            >
              <ArrowCounterClockwise size={14} /> Ricomincia il giro
            </button>
          </div>
          <ul className="mt-3 divide-y divide-border">
            {extracted.map((topic) => (
              <li key={topic.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 truncate text-sm text-ink/70 line-through decoration-ink/25">
                  {topic.text}
                </span>
                <button
                  type="button"
                  onClick={() => restore(topic.id)}
                  aria-label={`Rimetti nella ruota ${topic.text}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-ink/60 active:scale-95"
                >
                  <ArrowUUpLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => remove(topic.id)}
                  aria-label={`Elimina ${topic.text}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-ink/40 active:scale-95"
                >
                  <Trash size={14} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
