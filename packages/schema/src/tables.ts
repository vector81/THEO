import { relations } from "drizzle-orm";
import {
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";

export const toneEnum = pgEnum("tone", ["warm", "neutral", "sharp", "soft"]);
export const registerEnum = pgEnum("register", ["plain", "warm", "polished", "direct"]);
export const posEnum = pgEnum("pos", ["adj", "adv", "verb"]);
export const emotionFamilyEnum = pgEnum("emotion_family", [
  "steady",
  "energized",
  "calm",
  "focused",
  "recovering",
  "forward"
]);

const createdAt = timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const workers = pgTable("workers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt
});

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  contactEmail: text("contact_email"),
  deliveryPrefs: jsonb("delivery_prefs").$type<DeliveryPrefs>().notNull().default({}),
  createdAt
});

export const records = pgTable("records", {
  id: uuid("id").primaryKey().defaultRandom(),
  workerId: uuid("worker_id").notNull().references(() => workers.id),
  clientId: uuid("client_id").notNull().references(() => clients.id),
  date: date("date").notNull(),
  hours: numeric("hours").notNull(),
  source: text("source").notNull(),
  rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>().notNull(),
  confidence: doublePrecision("confidence").notNull(),
  createdAt
}, (table) => ({
  workerIdx: index("records_worker_id_idx").on(table.workerId),
  clientIdx: index("records_client_id_idx").on(table.clientId)
}));

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  label: text("label").notNull(),
  tone: toneEnum("tone").notNull(),
  intensity: integer("intensity").notNull(),
  isActive: integer("is_active").notNull().default(1)
}, (table) => ({
  slugUnique: uniqueIndex("activities_slug_unique").on(table.slug)
}));

export const subActivities = pgTable("sub_activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  parentId: uuid("parent_id").notNull().references(() => activities.id),
  label: text("label").notNull(),
  register: registerEnum("register").notNull(),
  embedding: text("embedding"),
  isActive: integer("is_active").notNull().default(1)
}, (table) => ({
  parentIdx: index("sub_activities_parent_id_idx").on(table.parentId)
}));

export const emotions = pgTable("emotions", {
  id: uuid("id").primaryKey().defaultRandom(),
  label: text("label").notNull(),
  valence: doublePrecision("valence").notNull(),
  arousal: doublePrecision("arousal").notNull(),
  family: emotionFamilyEnum("family").notNull(),
  isActive: integer("is_active").notNull().default(1)
});

export const descriptors = pgTable("descriptors", {
  id: uuid("id").primaryKey().defaultRandom(),
  word: text("word").notNull(),
  pos: posEnum("pos").notNull(),
  tone: toneEnum("tone").notNull(),
  freqWeight: doublePrecision("freq_weight").notNull(),
  isActive: integer("is_active").notNull().default(1)
}, (table) => ({
  wordToneUnique: uniqueIndex("descriptors_word_tone_unique").on(table.word, table.tone)
}));

export const closers = pgTable("closers", {
  id: uuid("id").primaryKey().defaultRandom(),
  label: text("label").notNull(),
  isActive: integer("is_active").notNull().default(1)
}, (table) => ({
  labelUnique: uniqueIndex("closers_label_unique").on(table.label)
}));

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  pattern: text("pattern").notNull(),
  slots: jsonb("slots").$type<TemplateSlot[]>().notNull(),
  register: registerEnum("register").notNull(),
  useCount: integer("use_count").notNull().default(0),
  isActive: integer("is_active").notNull().default(1)
}, (table) => ({
  patternUnique: uniqueIndex("templates_pattern_unique").on(table.pattern)
}));

export const cooldownLog = pgTable("cooldown_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id").notNull().references(() => clients.id),
  comboHash: text("combo_hash").notNull(),
  templateId: uuid("template_id").notNull().references(() => templates.id),
  lastFired: timestamp("last_fired", { withTimezone: true }).notNull(),
  fireCount: integer("fire_count").notNull().default(1),
  eligibleAt: timestamp("eligible_at", { withTimezone: true }).notNull()
}, (table) => ({
  clientComboUnique: uniqueIndex("cooldown_client_combo_unique").on(table.clientId, table.comboHash),
  templateIdx: index("cooldown_template_id_idx").on(table.templateId),
  clientEligibleIdx: index("cooldown_client_eligible_idx").on(table.clientId, table.eligibleAt)
}));

export const outputs = pgTable("outputs", {
  id: uuid("id").primaryKey().defaultRandom(),
  recordId: uuid("record_id").notNull().references(() => records.id),
  templateId: uuid("template_id").notNull().references(() => templates.id),
  text: text("text"),
  tagsUsed: jsonb("tags_used").$type<TagsUsed>().notNull(),
  comboHash: text("combo_hash").notNull(),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  channels: jsonb("channels").$type<DeliveryResult[]>().notNull().default([]),
  createdAt
}, (table) => ({
  recordIdx: index("outputs_record_id_idx").on(table.recordId),
  templateIdx: index("outputs_template_id_idx").on(table.templateId)
}));

export const workerRelations = relations(workers, ({ many }) => ({
  records: many(records)
}));

export const clientRelations = relations(clients, ({ many }) => ({
  records: many(records),
  cooldowns: many(cooldownLog)
}));

export type DeliveryPrefs = {
  sheets?: { enabled: boolean; spreadsheetId?: string; range?: string };
  email?: { enabled: boolean; dailyDigest?: boolean };
  webhook?: { enabled: boolean; url?: string };
};

export type TemplateSlot = {
  name: string;
  cat: "record" | "activity" | "emotion" | "descriptor" | "closer";
};

export type TagsUsed = {
  activity: string;
  emotion: string;
  descriptor: string;
  closer: string;
};

export type DeliveryResult = {
  channel: "sheets" | "email" | "webhook";
  ok: boolean;
  at: string;
  error?: string;
};
