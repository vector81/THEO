import { z } from "zod";

export const sourceSchema = z.enum(["email", "upload", "api"]);

export const rawRecordCandidateSchema = z.object({
  worker: z.string().min(1),
  client: z.string().min(1),
  date: z.string().min(1),
  hours: z.coerce.number().positive(),
  source: sourceSchema,
  rawPayload: z.record(z.string(), z.unknown()).default({})
});

export const extractedRecordSchema = z.object({
  worker: z.object({ id: z.string(), name: z.string() }),
  client: z.object({ id: z.string(), name: z.string() }),
  date: z.string(),
  hours: z.number().positive(),
  source: sourceSchema,
  rawPayload: z.record(z.string(), z.unknown()),
  confidence: z.number().min(0).max(1)
});

export const tagSchema = z.object({
  id: z.string(),
  label: z.string(),
  weight: z.number().positive().default(1),
  tone: z.enum(["warm", "neutral", "sharp", "soft"]).optional()
});

export const templateSchema = z.object({
  id: z.string(),
  pattern: z.string(),
  register: z.enum(["plain", "warm", "polished", "direct"]),
  useCount: z.number().int().nonnegative().default(0)
});

export type RawRecordCandidate = z.infer<typeof rawRecordCandidateSchema>;
export type ExtractedRecord = z.infer<typeof extractedRecordSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type Template = z.infer<typeof templateSchema>;
