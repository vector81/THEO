import type { ExtractedRecord, Template } from "@engine/schema";

export type RenderTags = {
  activity: string;
  emotion: string;
  descriptor: string;
  closer: string;
};

export type RenderInput = {
  record: ExtractedRecord;
  template: Template;
  tags: RenderTags;
};

export function renderTemplate(input: RenderInput): string {
  const values: Record<string, string> = {
    worker: input.record.worker.name,
    client: input.record.client.name,
    date_short: formatShortDate(input.record.date),
    hours: formatHours(input.record.hours),
    activity: input.tags.activity,
    emotion: input.tags.emotion,
    descriptor: input.tags.descriptor,
    closer: input.tags.closer
  };

  return input.template.pattern.replace(/\{([a-z_]+)\}/g, (_, slot: string) => {
    const value = values[slot];
    if (value === undefined) {
      throw new Error(`Template ${input.template.id} references unknown slot: ${slot}`);
    }
    return value;
  });
}

function formatShortDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    timeZone: "UTC"
  }).format(parsed);
}

function formatHours(hours: number): string {
  if (Number.isInteger(hours)) return String(hours);
  return hours.toFixed(1).replace(/\.0$/, "");
}
