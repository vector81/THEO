import { deliverToEnabledChannels, ConsoleSheetsAdapter } from "@engine/deliver";
import { selectIntent, type CooldownReader, type TagPool } from "@engine/enrich";
import { renderTemplate } from "@engine/generate";
import { extractRecord, type LookupStore, type PersonRow } from "@engine/ingest";
import type { ExtractedRecord, RawRecordCandidate } from "@engine/schema";

type OutputRow = {
  id: string;
  record: ExtractedRecord;
  templateId: string;
  text: string;
  comboHash: string;
};

const demoRecords: RawRecordCandidate[] = [
  {
    worker: "Maya",
    client: "Adam",
    date: "Wed 13 May",
    hours: 8,
    source: "api",
    rawPayload: { row: 1 }
  },
  {
    worker: "Jordan",
    client: "Priya",
    date: "Mon 11 May",
    hours: 4,
    source: "api",
    rawPayload: { row: 2 }
  },
  {
    worker: "Sam",
    client: "Marcus",
    date: "Fri 15 May",
    hours: 5,
    source: "api",
    rawPayload: { row: 3 }
  },
  {
    worker: "Maya",
    client: "Lena",
    date: "Wed 13 May",
    hours: 8,
    source: "api",
    rawPayload: { row: 4 }
  },
  {
    worker: "Alex",
    client: "Adam",
    date: "Sat 16 May",
    hours: 3,
    source: "api",
    rawPayload: { row: 5 }
  },
  {
    worker: "Riya",
    client: "Marcus",
    date: "Tue 12 May",
    hours: 7,
    source: "api",
    rawPayload: { row: 6 }
  }
];

const pool: TagPool = {
  activities: [
    { id: "act_deep_work", label: "deep work", weight: 1, tone: "neutral" },
    { id: "act_recovery", label: "recovery pause", weight: 1, tone: "soft" },
    { id: "act_collab", label: "collab session", weight: 1, tone: "warm" },
    { id: "act_build", label: "build phase", weight: 1, tone: "sharp" },
    { id: "act_admin", label: "admin cleanup", weight: 1, tone: "neutral" },
    { id: "act_strategy", label: "strategic review", weight: 1, tone: "neutral" }
  ],
  emotions: [
    { id: "emo_steady", label: "steady", weight: 1 },
    { id: "emo_measured", label: "measured", weight: 1 },
    { id: "emo_charged", label: "charged", weight: 1 },
    { id: "emo_locked", label: "locked in", weight: 1 },
    { id: "emo_grounded", label: "grounded", weight: 1 }
  ],
  descriptors: [
    { id: "desc_deliberate", label: "deliberate", weight: 1, tone: "neutral" },
    { id: "desc_unhurried", label: "unhurried", weight: 1, tone: "soft" },
    { id: "desc_sharp", label: "sharp", weight: 1, tone: "sharp" },
    { id: "desc_precise", label: "precise", weight: 1, tone: "sharp" },
    { id: "desc_clean", label: "clean", weight: 1, tone: "neutral" },
    { id: "desc_considered", label: "considered", weight: 1, tone: "warm" }
  ],
  closers: [
    { id: "close_land_clean", label: "landing clean", weight: 1 },
    { id: "close_reset", label: "resetting cleanly", weight: 1 },
    { id: "close_forward", label: "tracking forward", weight: 1 },
    { id: "close_out", label: "closed out tidy", weight: 1 }
  ],
  templates: [
    {
      id: "tmpl_client_had_worker",
      pattern:
        "{client} had {worker} in for a {descriptor} {hours} on {date_short}, focused {activity}, {closer}.",
      register: "plain",
      useCount: 0
    },
    {
      id: "tmpl_possessive",
      pattern:
        "{client}'s {date_short} with {worker} ran {emotion}, {hours} {descriptor} hours that felt like {activity}.",
      register: "warm",
      useCount: 0
    },
    {
      id: "tmpl_got_from",
      pattern:
        "{client} got {hours} {descriptor} hours from {worker} on {date_short}, the kind of {emotion} {activity} that kept {closer}.",
      register: "direct",
      useCount: 0
    },
    {
      id: "tmpl_spent_with",
      pattern:
        "{client} spent {date_short} with {worker} through a {descriptor} {activity}, {hours} hours that stayed {emotion} and kept {closer}.",
      register: "polished",
      useCount: 0
    }
  ]
};

class MemoryStore implements LookupStore, CooldownReader {
  private workers = new Map<string, PersonRow>();
  private clients = new Map<string, PersonRow>();
  private cooldowns = new Map<string, Date>();
  readonly outputs: OutputRow[] = [];

  async lookupOrCreateWorker(name: string): Promise<PersonRow> {
    return this.lookupOrCreate(this.workers, name, "worker");
  }

  async lookupOrCreateClient(name: string): Promise<PersonRow> {
    return this.lookupOrCreate(this.clients, name, "client");
  }

  async isComboEligible(clientId: string, comboHash: string, now: Date): Promise<boolean> {
    const eligibleAt = this.cooldowns.get(`${clientId}:${comboHash}`);
    return !eligibleAt || eligibleAt <= now;
  }

  writeCooldown(clientId: string, comboHash: string, now: Date): void {
    const eligibleAt = new Date(now);
    eligibleAt.setUTCDate(eligibleAt.getUTCDate() + 14);
    this.cooldowns.set(`${clientId}:${comboHash}`, eligibleAt);
  }

  writeOutput(row: OutputRow): void {
    this.outputs.push(row);
  }

  private lookupOrCreate(map: Map<string, PersonRow>, name: string, prefix: string): PersonRow {
    const key = name.trim().toLocaleLowerCase();
    const existing = map.get(key);
    if (existing) return existing;

    const row = { id: `${prefix}_${key.replace(/[^a-z0-9]+/g, "_")}`, name: name.trim() };
    map.set(key, row);
    return row;
  }
}

async function runPipeline(
  candidate: RawRecordCandidate,
  store: MemoryStore,
  random: () => number
): Promise<OutputRow> {
  const now = new Date("2026-05-10T00:00:00Z");
  const record = await extractRecord(candidate, store, now);
  const intent = await selectIntent(record, pool, store, now, random);
  const text = renderTemplate({
    record,
    template: intent.template,
    tags: {
      activity: intent.tags.activity.label,
      emotion: intent.tags.emotion.label,
      descriptor: intent.tags.descriptor.label,
      closer: intent.tags.closer.label
    }
  });
  const output: OutputRow = {
    id: `out_${store.outputs.length + 1}`,
    record,
    templateId: intent.template.id,
    text,
    comboHash: intent.comboHash
  };

  store.writeOutput(output);
  store.writeCooldown(record.client.id, intent.comboHash, now);

  await deliverToEnabledChannels(
    {
      outputId: output.id,
      recordId: `record_${store.outputs.length}`,
      worker: record.worker.name,
      client: record.client.name,
      text,
      channels: ["sheets"]
    },
    [new ConsoleSheetsAdapter()]
  );

  return output;
}

function scriptedRandom(values: number[]): () => number {
  let index = 0;
  return () => values[index++] ?? values.at(-1) ?? 0.5;
}

const store = new MemoryStore();

for (let idx = 0; idx < demoRecords.length; idx += 1) {
  const record = demoRecords[idx];
  if (!record) continue;
  const output = await runPipeline(record, store, demoRandom(idx));
  console.log(
    `#${String(idx + 1).padStart(2, "0")} ${output.record.worker.name} -> ${output.record.client.name}: ${output.text}`
  );
}

const duplicate = await runPipeline(
  demoRecords[0]!,
  store,
  scriptedRandom([
    0.01, 0.01, 0.01, 0.01, 0.01,
    0.35, 0.35, 0.35, 0.35, 0.35
  ])
);
console.log();
console.log("cooldown probe:");
console.log(`${duplicate.record.worker.name} -> ${duplicate.record.client.name}: ${duplicate.text}`);
console.log(
  duplicate.comboHash === store.outputs[0]?.comboHash
    ? "cooldown failed: duplicate combo reused"
    : "cooldown ok: duplicate record forced a fresh combo"
);

function demoRandom(index: number): () => number {
  const sequences = [
    [0.01, 0.01, 0.01, 0.01, 0.01],
    [0.2, 0.2, 0.2, 0.2, 0.8],
    [0.38, 0.42, 0.42, 0.55, 0.1],
    [0.55, 0.7, 0.58, 0.55, 0.9],
    [0.72, 0.88, 0.72, 0.88, 0.35],
    [0.9, 0.01, 0.9, 0.01, 0.7]
  ];
  return scriptedRandom(sequences[index] ?? [0.5]);
}
