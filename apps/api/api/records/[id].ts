import { SupabasePipelineStore } from "@engine/store";

export default async function handler(req: any, res: any) {
  const { id } = req.query;
  const recordId = Array.isArray(id) ? id[0] : id;
  if (!recordId) {
    res.status(400).json({ error: "id_required" });
    return;
  }

  try {
    const store = new SupabasePipelineStore();
    const record = await store.readRecord(recordId);
    if (!record) {
      res.status(404).json({ error: "record_not_found", id: recordId });
      return;
    }

    const output = await store.readLatestOutput(recordId);
    res.status(200).json({ id: recordId, record, output });
  } catch (error) {
    res.status(500).json({
      error: "record_read_failed",
      message: error instanceof Error ? error.message : "Unknown record read error"
    });
  }
}
