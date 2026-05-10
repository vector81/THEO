import type { DeliveryResult } from "@engine/schema";

export type DeliveryChannel = "sheets" | "email" | "webhook";

export type DeliveryJob = {
  outputId: string;
  recordId: string;
  worker: string;
  client: string;
  text: string;
  channels: DeliveryChannel[];
};

export type DeliveryAdapter = {
  channel: DeliveryChannel;
  deliver(job: DeliveryJob): Promise<DeliveryResult>;
};

export async function deliverToEnabledChannels(
  job: DeliveryJob,
  adapters: DeliveryAdapter[]
): Promise<DeliveryResult[]> {
  const enabled = new Set(job.channels);
  const activeAdapters = adapters.filter((adapter) => enabled.has(adapter.channel));
  return Promise.all(activeAdapters.map((adapter) => adapter.deliver(job)));
}

export class ConsoleSheetsAdapter implements DeliveryAdapter {
  readonly channel = "sheets";

  async deliver(job: DeliveryJob): Promise<DeliveryResult> {
    return {
      channel: this.channel,
      ok: true,
      at: new Date().toISOString(),
      error: `demo append: ${job.worker} -> ${job.client}`
    };
  }
}
