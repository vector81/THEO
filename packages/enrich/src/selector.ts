import { createHash } from "node:crypto";
import type { ExtractedRecord, Tag, Template } from "@engine/schema";

export type TagPool = {
  activities: Tag[];
  emotions: Tag[];
  descriptors: Tag[];
  closers: Tag[];
  templates: Template[];
};

export type SelectedIntent = {
  template: Template;
  tags: {
    activity: Tag;
    emotion: Tag;
    descriptor: Tag;
    closer: Tag;
  };
  comboHash: string;
};

export type CooldownReader = {
  isComboEligible(clientId: string, comboHash: string, now: Date): Promise<boolean>;
};

export type RandomSource = () => number;

export async function selectIntent(
  record: ExtractedRecord,
  pool: TagPool,
  cooldown: CooldownReader,
  now = new Date(),
  random: RandomSource = Math.random
): Promise<SelectedIntent> {
  assertPool(pool);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const activity = pickWeighted(pool.activities, random);
    const emotion = pickWeighted(pool.emotions, random);
    const descriptor = pickWeighted(pool.descriptors, random);
    const closer = pickWeighted(pool.closers, random);
    const template = pickTemplate(pool.templates, descriptor, random);
    const comboHash = hashCombo(template.id, [
      activity.id,
      emotion.id,
      descriptor.id,
      closer.id
    ]);

    if (await cooldown.isComboEligible(record.client.id, comboHash, now)) {
      return {
        template,
        tags: { activity, emotion, descriptor, closer },
        comboHash
      };
    }
  }

  throw new Error(`No eligible tag/template combo for client ${record.client.name}`);
}

export function hashCombo(templateId: string, tagIds: string[]): string {
  return createHash("sha256")
    .update([templateId, ...tagIds.sort()].join(":"))
    .digest("hex");
}

function pickTemplate(templates: Template[], descriptor: Tag, random: RandomSource): Template {
  const tone = descriptor.tone;
  const registerMatch = templates.filter((template) => {
    if (!tone) return true;
    if (tone === "sharp") return template.register === "direct" || template.register === "polished";
    if (tone === "soft" || tone === "warm") return template.register === "warm" || template.register === "plain";
    return true;
  });
  return pickWeighted(registerMatch.length > 0 ? registerMatch : templates, random);
}

function pickWeighted<T extends { weight?: number; useCount?: number }>(
  items: T[],
  random: RandomSource
): T {
  const weighted = items.map((item) => ({
    item,
    weight: Math.max(0.0001, item.weight ?? 1) / Math.max(1, (item.useCount ?? 0) + 1)
  }));
  const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = random() * total;

  for (const entry of weighted) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry.item;
  }

  const fallback = weighted.at(-1)?.item;
  if (!fallback) throw new Error("Cannot pick from an empty weighted list");
  return fallback;
}

function assertPool(pool: TagPool): void {
  for (const [key, rows] of Object.entries(pool)) {
    if (rows.length === 0) throw new Error(`Tag pool is empty: ${key}`);
  }
}
