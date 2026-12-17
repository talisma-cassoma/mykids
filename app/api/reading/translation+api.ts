import { appendFile, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

interface ChunkPair {
  arabic: string;
  french: string;
}

interface TranslationRecord {
  id: string;
  title: string;
  arabicSentence: string;
  frenchSentence: string;
  chunks: ChunkPair[];
}

const TRANSLATION_FILE = resolve(
  process.cwd(),
  "app/games/yachane/readingGame/translation.txt"
);

function formatRecord(record: TranslationRecord): string {
  const chunkLines = record.chunks.map(
    (chunk, index) => `  ${index + 1}. AR: ${chunk.arabic} | FR: ${chunk.french}`
  );

  return [
    `CYCLE_ID: ${record.id}`,
    `TITLE: ${record.title}`,
    `ARABIC_SENTENCE: ${record.arabicSentence}`,
    `FRENCH_SENTENCE: ${record.frenchSentence}`,
    "CHUNK_PAIRS:",
    ...chunkLines,
    "",
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === "reset") {
      await writeFile(TRANSLATION_FILE, "", "utf8");
      return Response.json({ ok: true, reset: true });
    }

    const record = body.record as TranslationRecord | undefined;
    if (
      !record?.id ||
      typeof record.arabicSentence !== "string" ||
      typeof record.frenchSentence !== "string"
    ) {
      return Response.json({ ok: false, error: "Invalid translation record" }, { status: 400 });
    }

    const existing = await readFile(TRANSLATION_FILE, "utf8").catch(() => "");
    const cycleMarker = `CYCLE_ID: ${record.id}`;

    if (existing.includes(cycleMarker)) {
      return Response.json({ ok: true, added: false });
    }

    await appendFile(TRANSLATION_FILE, formatRecord(record), "utf8");
    return Response.json({ ok: true, added: true, file: TRANSLATION_FILE });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
