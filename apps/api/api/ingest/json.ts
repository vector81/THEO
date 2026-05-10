import { extractRecord } from "@engine/ingest";
import { rawRecordCandidateSchema } from "@engine/schema";
import { SupabasePipelineStore } from "@engine/store";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  try {
    const candidate = rawRecordCandidateSchema.parse({
      ...req.body,
      source: req.body?.source ?? "api",
      rawPayload: req.body?.rawPayload ?? req.body
    });
    const store = new SupabasePipelineStore();
    const extracted = await extractRecord(candidate, store);
    const record = await store.writeRecord(extracted);

    res.status(201).json({
      accepted: true,
      record_id: record.id,
      record: extracted
    });
  } catch (error) {
    res.status(400).json({
      error: "ingest_failed",
      message: error instanceof Error ? error.message : "Unknown ingest error"
    });
  }
}
