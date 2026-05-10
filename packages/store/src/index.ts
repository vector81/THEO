import type { CooldownReader, TagPool } from "@engine/enrich";
import type { LookupStore, PersonRow } from "@engine/ingest";
import type { DeliveryResult, ExtractedRecord, TagsUsed } from "@engine/schema";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

type SupabaseConfig = {
  url: string;
  serviceKey: string;
};

type RestOptions = {
  method?: "GET" | "POST" | "PATCH";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  prefer?: string;
};

type TableRow = Record<string, Json>;

type ActivityRow = {
  id: string;
  label: string;
  tone: "warm" | "neutral" | "sharp" | "soft";
  intensity: number;
};

type EmotionRow = {
  id: string;
  label: string;
};

type DescriptorRow = {
  id: string;
  word: string;
  tone: "warm" | "neutral" | "sharp" | "soft";
  freq_weight: number;
};

type CloserRow = {
  id: string;
  label: string;
};

type TemplateRow = {
  id: string;
  pattern: string;
  register: "plain" | "warm" | "polished" | "direct";
  use_count: number;
};

type RecordRow = {
  id: string;
  date: string;
  hours: string | number;
  source: ExtractedRecord["source"];
  raw_payload: Record<string, unknown>;
  confidence: number;
  workers?: PersonRow;
  clients?: PersonRow;
};

export type OutputRow = {
  id: string;
  record_id: string;
  template_id: string;
  text: string | null;
  tags_used: TagsUsed;
  combo_hash: string;
  delivered_at: string | null;
  channels: DeliveryResult[];
  created_at: string;
};

export function getSupabaseConfig(env: NodeJS.ProcessEnv = process.env): SupabaseConfig {
  const url = env.SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_KEY");
  }

  return { url: url.replace(/\/$/, ""), serviceKey };
}

export class SupabaseRestClient {
  constructor(private readonly config: SupabaseConfig = getSupabaseConfig()) {}

  async select<T>(table: string, query: Record<string, string | number | boolean | undefined> = {}): Promise<T[]> {
    return this.request<T[]>(`/rest/v1/${table}`, { query });
  }

  async insert<T>(table: string, rows: TableRow | TableRow[], query: Record<string, string | undefined> = {}): Promise<T[]> {
    return this.request<T[]>(`/rest/v1/${table}`, {
      method: "POST",
      query,
      body: rows,
      prefer: "return=representation"
    });
  }

  async upsert<T>(
    table: string,
    rows: TableRow | TableRow[],
    onConflict: string,
    query: Record<string, string | undefined> = {}
  ): Promise<T[]> {
    return this.request<T[]>(`/rest/v1/${table}`, {
      method: "POST",
      query: { ...query, on_conflict: onConflict },
      body: rows,
      prefer: "resolution=merge-duplicates,return=representation"
    });
  }

  async patch<T>(
    table: string,
    values: TableRow,
    query: Record<string, string | number | boolean | undefined>
  ): Promise<T[]> {
    return this.request<T[]>(`/rest/v1/${table}`, {
      method: "PATCH",
      query,
      body: values,
      prefer: "return=representation"
    });
  }

  private async request<T>(path: string, options: RestOptions = {}): Promise<T> {
    const url = new URL(`${this.config.url}${path}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers: Record<string, string> = {
      apikey: this.config.serviceKey,
      Authorization: `Bearer ${this.config.serviceKey}`,
      Accept: "application/json"
    };

    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.prefer) headers.Prefer = options.prefer;

    const init: RequestInit = {
      method: options.method ?? "GET",
      headers
    };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);

    const response = await fetch(url, init);

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`Supabase ${response.status}: ${text}`);
    }

    return (text ? JSON.parse(text) : null) as T;
  }
}

export class SupabasePipelineStore implements LookupStore, CooldownReader {
  constructor(private readonly db = new SupabaseRestClient()) {}

  async lookupOrCreateWorker(name: string): Promise<PersonRow> {
    return this.lookupOrCreatePerson("workers", name);
  }

  async lookupOrCreateClient(name: string): Promise<PersonRow> {
    return this.lookupOrCreatePerson("clients", name);
  }

  async isComboEligible(clientId: string, comboHash: string, now: Date): Promise<boolean> {
    const rows = await this.db.select<{ eligible_at: string }>("cooldown_log", {
      select: "eligible_at",
      client_id: `eq.${clientId}`,
      combo_hash: `eq.${comboHash}`,
      limit: 1
    });
    const eligibleAt = rows[0]?.eligible_at;
    return !eligibleAt || new Date(eligibleAt) <= now;
  }

  async loadTagPool(): Promise<TagPool> {
    const [activities, emotions, descriptors, closers, templates] = await Promise.all([
      this.db.select<ActivityRow>("activities", { select: "id,label,tone,intensity", is_active: "eq.1" }),
      this.db.select<EmotionRow>("emotions", { select: "id,label", is_active: "eq.1" }),
      this.db.select<DescriptorRow>("descriptors", { select: "id,word,tone,freq_weight", is_active: "eq.1" }),
      this.db.select<CloserRow>("closers", { select: "id,label", is_active: "eq.1" }),
      this.db.select<TemplateRow>("templates", { select: "id,pattern,register,use_count", is_active: "eq.1" })
    ]);

    return {
      activities: activities.map((row) => ({
        id: row.id,
        label: row.label,
        tone: row.tone,
        weight: Math.max(1, row.intensity)
      })),
      emotions: emotions.map((row) => ({ id: row.id, label: row.label, weight: 1 })),
      descriptors: descriptors.map((row) => ({
        id: row.id,
        label: row.word,
        tone: row.tone,
        weight: row.freq_weight
      })),
      closers: closers.map((row) => ({ id: row.id, label: row.label, weight: 1 })),
      templates: templates.map((row) => ({
        id: row.id,
        pattern: row.pattern,
        register: row.register,
        useCount: row.use_count
      }))
    };
  }

  async writeRecord(record: ExtractedRecord): Promise<{ id: string }> {
    const rows = await this.db.insert<{ id: string }>("records", {
      worker_id: record.worker.id,
      client_id: record.client.id,
      date: record.date,
      hours: record.hours,
      source: record.source,
      raw_payload: record.rawPayload as Json,
      confidence: record.confidence
    });
    return requireOne(rows, "records insert");
  }

  async readRecord(id: string): Promise<(ExtractedRecord & { id: string }) | null> {
    const rows = await this.db.select<RecordRow>("records", {
      select: "id,date,hours,source,raw_payload,confidence,workers(id,name),clients(id,name)",
      id: `eq.${id}`,
      limit: 1
    });
    const row = rows[0];
    if (!row?.workers || !row.clients) return null;

    return {
      id: row.id,
      worker: row.workers,
      client: row.clients,
      date: row.date,
      hours: Number(row.hours),
      source: row.source,
      rawPayload: row.raw_payload,
      confidence: row.confidence
    };
  }

  async writeOutput(input: {
    recordId: string;
    templateId: string;
    text: string;
    tagsUsed: TagsUsed;
    comboHash: string;
    channels: DeliveryResult[];
  }): Promise<{ id: string }> {
    const rows = await this.db.insert<{ id: string }>("outputs", {
      record_id: input.recordId,
      template_id: input.templateId,
      text: input.text,
      tags_used: input.tagsUsed as unknown as Json,
      combo_hash: input.comboHash,
      channels: input.channels as unknown as Json
    });
    await this.incrementTemplateUseCount(input.templateId);
    return requireOne(rows, "outputs insert");
  }

  async readLatestOutput(recordId: string): Promise<OutputRow | null> {
    const rows = await this.db.select<OutputRow>("outputs", {
      select: "id,record_id,template_id,text,tags_used,combo_hash,delivered_at,channels,created_at",
      record_id: `eq.${recordId}`,
      order: "created_at.desc",
      limit: 1
    });
    return rows[0] ?? null;
  }

  async writeCooldown(clientId: string, comboHash: string, templateId: string, now: Date): Promise<void> {
    const eligibleAt = new Date(now);
    eligibleAt.setUTCDate(eligibleAt.getUTCDate() + 14);
    await this.db.upsert(
      "cooldown_log",
      {
        client_id: clientId,
        combo_hash: comboHash,
        template_id: templateId,
        last_fired: now.toISOString(),
        eligible_at: eligibleAt.toISOString()
      },
      "client_id,combo_hash"
    );
  }

  private async lookupOrCreatePerson(table: "workers" | "clients", name: string): Promise<PersonRow> {
    const cleanName = name.trim();
    const rows = await this.db.select<PersonRow>(table, {
      select: "id,name",
      name: `eq.${cleanName}`,
      limit: 1
    });
    if (rows[0]) return rows[0];

    const inserted = await this.db.insert<PersonRow>(table, { name: cleanName });
    return requireOne(inserted, `${table} insert`);
  }

  private async incrementTemplateUseCount(templateId: string): Promise<void> {
    const rows = await this.db.select<{ use_count: number }>("templates", {
      select: "use_count",
      id: `eq.${templateId}`,
      limit: 1
    });
    const current = rows[0]?.use_count ?? 0;
    await this.db.patch<TemplateRow>("templates", { use_count: current + 1 }, { id: `eq.${templateId}` });
  }
}

function requireOne<T>(rows: T[], label: string): T {
  const row = rows[0];
  if (!row) throw new Error(`${label} returned no rows`);
  return row;
}
