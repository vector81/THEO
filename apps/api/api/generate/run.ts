import { deliverToEnabledChannels, ConsoleSheetsAdapter } from "@engine/deliver";
import { selectIntent } from "@engine/enrich";
import { renderTemplate } from "@engine/generate";
import { SupabasePipelineStore } from "@engine/store";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const recordId = req.body?.record_id;
  if (typeof recordId !== "string" || recordId.length === 0) {
    res.status(400).json({ error: "record_id_required" });
    return;
  }

  try {
    const store = new SupabasePipelineStore();
    const record = await store.readRecord(recordId);
    if (!record) {
      res.status(404).json({ error: "record_not_found", record_id: recordId });
      return;
    }

    const now = new Date();
    const pool = await store.loadTagPool();
    const intent = await selectIntent(record, pool, store, now);
    const tagsUsed = {
      activity: intent.tags.activity.label,
      emotion: intent.tags.emotion.label,
      descriptor: intent.tags.descriptor.label,
      closer: intent.tags.closer.label
    };
    const text = renderTemplate({
      record,
      template: intent.template,
      tags: tagsUsed
    });
    const channels = await deliverToEnabledChannels(
      {
        outputId: "pending",
        recordId,
        worker: record.worker.name,
        client: record.client.name,
        text,
        channels: ["sheets"]
      },
      [new ConsoleSheetsAdapter()]
    );
    const output = await store.writeOutput({
      recordId,
      templateId: intent.template.id,
      text,
      tagsUsed,
      comboHash: intent.comboHash,
      channels
    });
    await store.writeCooldown(record.client.id, intent.comboHash, intent.template.id, now);

    res.status(201).json({
      accepted: true,
      record_id: recordId,
      output_id: output.id,
      text,
      tags_used: tagsUsed,
      channels
    });
  } catch (error) {
    res.status(500).json({
      error: "generate_failed",
      message: error instanceof Error ? error.message : "Unknown generation error"
    });
  }
}
