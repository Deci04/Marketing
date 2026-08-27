"use server";

import { revalidatePath } from "next/cache";
import { currentContext } from "@/lib/current";
import {
  addTopics,
  deleteTopic,
  extractTopic,
  restoreAllTopics,
  restoreTopic,
} from "@/lib/dibattitino";

type Result = { ok: boolean; error?: string };

/** Aggiunge uno o più argomenti alla ruota (una riga = un argomento). */
export async function addTopicsAction(
  raw: string
): Promise<Result & { added?: number }> {
  const ctx = await currentContext();
  if (!ctx) return { ok: false, error: "Non autorizzato" };

  const created = await addTopics(ctx.workspaceId, raw);
  if (created.length === 0)
    return { ok: false, error: "Argomento vuoto o già nella ruota" };

  revalidatePath("/dibattitino");
  return { ok: true, added: created.length };
}

/** Estrae l'argomento su cui si è fermata la ruota: esce dalla ruota e finisce
 *  fra gli estratti. Se qualcun altro l'ha già estratto, la girata non vale. */
export async function extractTopicAction(
  id: string
): Promise<Result & { text?: string }> {
  const ctx = await currentContext();
  if (!ctx) return { ok: false, error: "Non autorizzato" };

  const topic = await extractTopic(ctx.workspaceId, id);
  if (!topic) return { ok: false, error: "Argomento già estratto o rimosso" };

  revalidatePath("/dibattitino");
  return { ok: true, text: topic.text };
}

/** Rimette un argomento estratto dentro la ruota. */
export async function restoreTopicAction(id: string): Promise<Result> {
  const ctx = await currentContext();
  if (!ctx) return { ok: false, error: "Non autorizzato" };

  if (!(await restoreTopic(ctx.workspaceId, id)))
    return { ok: false, error: "Argomento non trovato" };

  revalidatePath("/dibattitino");
  return { ok: true };
}

/** Nuovo giro: tutti gli estratti tornano nella ruota. */
export async function restoreAllTopicsAction(): Promise<Result & { restored?: number }> {
  const ctx = await currentContext();
  if (!ctx) return { ok: false, error: "Non autorizzato" };

  const restored = await restoreAllTopics(ctx.workspaceId);
  revalidatePath("/dibattitino");
  return { ok: true, restored };
}

/** Elimina un argomento per sempre. */
export async function deleteTopicAction(id: string): Promise<Result> {
  const ctx = await currentContext();
  if (!ctx) return { ok: false, error: "Non autorizzato" };

  if (!(await deleteTopic(ctx.workspaceId, id)))
    return { ok: false, error: "Argomento non trovato" };

  revalidatePath("/dibattitino");
  return { ok: true };
}
