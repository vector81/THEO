# Graph Report - theo  (2026-05-10)

## Corpus Check
- 21 files · ~5,984 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 97 nodes · 92 edges · 21 communities (19 shown, 2 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 14|Community 14]]

## God Nodes (most connected - your core abstractions)
1. `MemoryStore` - 7 edges
2. `runPipeline()` - 7 edges
3. `selectIntent()` - 6 edges
4. `renderTemplate()` - 4 edges
5. `pickTemplate()` - 3 edges
6. `pickWeighted()` - 3 edges
7. `deliverToEnabledChannels()` - 2 edges
8. `ConsoleSheetsAdapter` - 2 edges
9. `hashCombo()` - 2 edges
10. `assertPool()` - 2 edges

## Surprising Connections (you probably didn't know these)
- `runPipeline()` --calls--> `deliverToEnabledChannels()`  [INFERRED]
  scripts/demo.ts → packages/deliver/src/adapters.ts
- `runPipeline()` --calls--> `selectIntent()`  [INFERRED]
  scripts/demo.ts → packages/enrich/src/selector.ts
- `runPipeline()` --calls--> `renderTemplate()`  [INFERRED]
  scripts/demo.ts → packages/generate/src/renderer.ts
- `runPipeline()` --calls--> `extractRecord()`  [INFERRED]
  scripts/demo.ts → packages/ingest/src/extract.ts

## Communities (21 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (21): activities, clientRelations, clients, cooldownLog, createdAt, DeliveryPrefs, DeliveryResult, descriptors (+13 more)

### Community 1 - "Community 1"
Cohesion: 0.21
Nodes (5): MemoryStore, runPipeline(), extractRecord(), LookupStore, PersonRow

### Community 2 - "Community 2"
Cohesion: 0.31
Nodes (9): assertPool(), CooldownReader, hashCombo(), pickTemplate(), pickWeighted(), RandomSource, SelectedIntent, selectIntent() (+1 more)

### Community 3 - "Community 3"
Cohesion: 0.2
Nodes (9): ExtractedRecord, extractedRecordSchema, RawRecordCandidate, rawRecordCandidateSchema, sourceSchema, Tag, tagSchema, Template (+1 more)

### Community 4 - "Community 4"
Cohesion: 0.29
Nodes (5): ConsoleSheetsAdapter, deliverToEnabledChannels(), DeliveryAdapter, DeliveryChannel, DeliveryJob

### Community 5 - "Community 5"
Cohesion: 0.33
Nodes (6): demoRandom(), demoRecords, OutputRow, pool, scriptedRandom(), store

### Community 6 - "Community 6"
Cohesion: 0.47
Nodes (5): formatHours(), formatShortDate(), RenderInput, RenderTags, renderTemplate()

## Knowledge Gaps
- **47 isolated node(s):** `DeliveryChannel`, `DeliveryJob`, `DeliveryAdapter`, `TagPool`, `SelectedIntent` (+42 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `runPipeline()` connect `Community 1` to `Community 2`, `Community 4`, `Community 5`, `Community 6`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Why does `selectIntent()` connect `Community 2` to `Community 1`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Why does `deliverToEnabledChannels()` connect `Community 4` to `Community 1`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `runPipeline()` (e.g. with `extractRecord()` and `selectIntent()`) actually correct?**
  _`runPipeline()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `DeliveryChannel`, `DeliveryJob`, `DeliveryAdapter` to the rest of the system?**
  _47 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.09 - nodes in this community are weakly interconnected._