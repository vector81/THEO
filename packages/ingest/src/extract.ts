import * as chrono from "chrono-node";
import {
  type ExtractedRecord,
  type RawRecordCandidate,
  rawRecordCandidateSchema
} from "@engine/schema";

export type PersonRow = {
  id: string;
  name: string;
};

export type LookupStore = {
  lookupOrCreateWorker(name: string): Promise<PersonRow>;
  lookupOrCreateClient(name: string): Promise<PersonRow>;
};

export async function extractRecord(
  input: RawRecordCandidate,
  store: LookupStore,
  now = new Date()
): Promise<ExtractedRecord> {
  const parsed = rawRecordCandidateSchema.parse(input);
  const worker = await store.lookupOrCreateWorker(parsed.worker);
  const client = await store.lookupOrCreateClient(parsed.client);
  const parsedDate = chrono.parseDate(parsed.date, now, { forwardDate: true });
  const date = parsedDate ?? new Date(parsed.date);
  const dateClean = !Number.isNaN(date.getTime());

  const missingPenalty = [
    parsed.worker,
    parsed.client,
    parsed.date,
    String(parsed.hours)
  ].filter(Boolean).length;
  const confidence = dateClean ? 1 : Math.max(0.55, missingPenalty / 4 - 0.2);

  if (!dateClean) {
    throw new Error(`Could not parse record date: ${parsed.date}`);
  }

  return {
    worker,
    client,
    date: date.toISOString().slice(0, 10),
    hours: parsed.hours,
    source: parsed.source,
    rawPayload: parsed.rawPayload,
    confidence
  };
}
