import { SupabaseRestClient } from "@engine/store";

const db = new SupabaseRestClient();

await db.upsert(
  "activities",
  [
    { slug: "deep_work", label: "deep work", tone: "neutral", intensity: 1 },
    { slug: "recovery_pause", label: "recovery pause", tone: "soft", intensity: 1 },
    { slug: "collab_session", label: "collab session", tone: "warm", intensity: 1 },
    { slug: "build_phase", label: "build phase", tone: "sharp", intensity: 1 },
    { slug: "admin_cleanup", label: "admin cleanup", tone: "neutral", intensity: 1 },
    { slug: "strategic_review", label: "strategic review", tone: "neutral", intensity: 1 }
  ],
  "slug"
);

await db.upsert(
  "emotions",
  [
    { label: "steady", valence: 0.2, arousal: 0.2, family: "steady" },
    { label: "measured", valence: 0.1, arousal: 0.1, family: "focused" },
    { label: "charged", valence: 0.4, arousal: 0.7, family: "energized" },
    { label: "locked in", valence: 0.3, arousal: 0.5, family: "focused" },
    { label: "grounded", valence: 0.2, arousal: -0.1, family: "calm" }
  ],
  "label"
);

await db.upsert(
  "descriptors",
  [
    { word: "deliberate", pos: "adj", tone: "neutral", freq_weight: 1 },
    { word: "unhurried", pos: "adj", tone: "soft", freq_weight: 1 },
    { word: "sharp", pos: "adj", tone: "sharp", freq_weight: 1 },
    { word: "precise", pos: "adj", tone: "sharp", freq_weight: 1 },
    { word: "clean", pos: "adj", tone: "neutral", freq_weight: 1 },
    { word: "considered", pos: "adj", tone: "warm", freq_weight: 1 }
  ],
  "word,tone"
);

await db.upsert(
  "closers",
  [
    { label: "landing clean" },
    { label: "resetting cleanly" },
    { label: "tracking forward" },
    { label: "closed out tidy" }
  ],
  "label"
);

await db.upsert(
  "templates",
  [
    {
      pattern:
        "{client} had {worker} in for a {descriptor} {hours} on {date_short}, focused {activity}, {closer}.",
      slots: [
        { name: "client", cat: "record" },
        { name: "worker", cat: "record" },
        { name: "descriptor", cat: "descriptor" },
        { name: "hours", cat: "record" },
        { name: "date_short", cat: "record" },
        { name: "activity", cat: "activity" },
        { name: "closer", cat: "closer" }
      ],
      register: "plain"
    },
    {
      pattern:
        "{client}'s {date_short} with {worker} ran {emotion}, {hours} {descriptor} hours that felt like {activity}.",
      slots: [
        { name: "client", cat: "record" },
        { name: "date_short", cat: "record" },
        { name: "worker", cat: "record" },
        { name: "emotion", cat: "emotion" },
        { name: "hours", cat: "record" },
        { name: "descriptor", cat: "descriptor" },
        { name: "activity", cat: "activity" }
      ],
      register: "warm"
    },
    {
      pattern:
        "{client} got {hours} {descriptor} hours from {worker} on {date_short}, the kind of {emotion} {activity} that kept {closer}.",
      slots: [
        { name: "client", cat: "record" },
        { name: "hours", cat: "record" },
        { name: "descriptor", cat: "descriptor" },
        { name: "worker", cat: "record" },
        { name: "date_short", cat: "record" },
        { name: "emotion", cat: "emotion" },
        { name: "activity", cat: "activity" },
        { name: "closer", cat: "closer" }
      ],
      register: "direct"
    },
    {
      pattern:
        "{client} spent {date_short} with {worker} through a {descriptor} {activity}, {hours} hours that stayed {emotion} and kept {closer}.",
      slots: [
        { name: "client", cat: "record" },
        { name: "date_short", cat: "record" },
        { name: "worker", cat: "record" },
        { name: "descriptor", cat: "descriptor" },
        { name: "activity", cat: "activity" },
        { name: "hours", cat: "record" },
        { name: "emotion", cat: "emotion" },
        { name: "closer", cat: "closer" }
      ],
      register: "polished"
    }
  ],
  "pattern"
);

console.log("seeded Supabase lookup tables");
