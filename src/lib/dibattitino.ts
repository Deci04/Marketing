import { db } from "@/lib/db";
import { scopedWhere } from "@/lib/workspace";
import { parseTopicInput } from "@/lib/dibattitino-wheel";

// Matematica/geometria della ruota: pure e client-safe, definite in
// dibattitino-wheel.ts. Re-esportate qui per i consumer server; i CLIENT component
// devono importare da "@/lib/dibattitino-wheel" per non trascinare db nel bundle.
export {
  WHEEL_COLORS,
  SPIN_MS,
  SPIN_TURNS,
  TOPIC_MAX_LENGTH,
  sliceAngle,
  sliceColor,
  slicePath,
  pickIndex,
  randomJitter,
  spinTarget,
  landedIndex,
  showsLabels,
  labelFor,
  parseTopicInput,
  type WheelColor,
} from "@/lib/dibattitino-wheel";

export type Topic = {
  id: string;
  text: string;
  createdAt: Date;
  extractedAt: Date | null;
};

/** Argomenti ancora nella ruota, nell'ordine in cui sono stati aggiunti. */
export async function listWheelTopics(workspaceId: string): Promise<Topic[]> {
  return db.debateTopic.findMany({
    where: scopedWhere(workspaceId, { extractedAt: null }),
    orderBy: { createdAt: "asc" },
    select: { id: true, text: true, createdAt: true, extractedAt: true },
  });
}

/** Argomenti già usciti, dal più recente (l'ultimo estratto in cima). */
export async function listExtractedTopics(workspaceId: string): Promise<Topic[]> {
  return db.debateTopic.findMany({
    where: scopedWhere(workspaceId, { extractedAt: { not: null } }),
    orderBy: { extractedAt: "desc" },
    select: { id: true, text: true, createdAt: true, extractedAt: true },
  });
}

/** Aggiunge uno o più argomenti (una riga = un argomento). Scarta i doppioni
 *  già presenti nella ruota; ritorna quelli davvero creati. */
export async function addTopics(workspaceId: string, raw: string): Promise<Topic[]> {
  const texts = parseTopicInput(raw);
  if (texts.length === 0) return [];

  const existing = await db.debateTopic.findMany({
    where: scopedWhere(workspaceId, { extractedAt: null }),
    select: { text: true },
  });
  const taken = new Set(existing.map((t) => t.text.toLowerCase()));
  const fresh = texts.filter((t) => !taken.has(t.toLowerCase()));
  if (fresh.length === 0) return [];

  const created: Topic[] = [];
  for (const text of fresh) {
    created.push(
      await db.debateTopic.create({
        data: { workspaceId, text },
        select: { id: true, text: true, createdAt: true, extractedAt: true },
      })
    );
  }
  return created;
}

/** Segna un argomento come estratto (esce dalla ruota). Ritorna null se non esiste
 *  in questo spazio o se qualcun altro l'ha già estratto. */
export async function extractTopic(
  workspaceId: string,
  id: string
): Promise<Topic | null> {
  const { count } = await db.debateTopic.updateMany({
    where: scopedWhere(workspaceId, { id, extractedAt: null }),
    data: { extractedAt: new Date() },
  });
  if (count === 0) return null;
  return db.debateTopic.findFirst({
    where: scopedWhere(workspaceId, { id }),
    select: { id: true, text: true, createdAt: true, extractedAt: true },
  });
}

/** Rimette un argomento estratto nella ruota. */
export async function restoreTopic(workspaceId: string, id: string): Promise<boolean> {
  const { count } = await db.debateTopic.updateMany({
    where: scopedWhere(workspaceId, { id, extractedAt: { not: null } }),
    data: { extractedAt: null },
  });
  return count > 0;
}

/** Nuovo giro: tutti gli argomenti estratti tornano nella ruota. */
export async function restoreAllTopics(workspaceId: string): Promise<number> {
  const { count } = await db.debateTopic.updateMany({
    where: scopedWhere(workspaceId, { extractedAt: { not: null } }),
    data: { extractedAt: null },
  });
  return count;
}

/** Elimina un argomento (dalla ruota o dagli estratti). */
export async function deleteTopic(workspaceId: string, id: string): Promise<boolean> {
  const { count } = await db.debateTopic.deleteMany({
    where: scopedWhere(workspaceId, { id }),
  });
  return count > 0;
}
