// Phase-one fixtures only. Replace these when the entries and community APIs exist.
export interface SampleEntry {
  id: string;
  author: string;
  username: string;
  subject: string;
  title: string;
  paragraphs: string[];
  time: string;
  minutes: number;
}

export const sampleEntries: SampleEntry[] = [
  {
    id: "small-beginnings",
    author: "Maya Chen",
    username: "mayachen",
    subject: "Field notes",
    title: "In praise of small beginnings.",
    paragraphs: [
      "This morning I opened a notebook to the first page. No plan, no particular ambition. Just the date, the weather, and a sentence about the light coming through the kitchen window.",
      "I’m trying to remember that a practice doesn’t have to be impressive to be worth keeping. Sometimes showing up is the whole entry.",
    ],
    time: "09:42",
    minutes: 2,
  },
  {
    id: "internet-garden",
    author: "Oliver Brooks",
    username: "oliverb",
    subject: "On the internet",
    title: "A little less noise. A little more garden.",
    paragraphs: [
      "The corners of the internet I return to are rarely the loudest. They’re the places where someone is quietly making something, explaining a difficult idea, or asking a good question.",
      "What if we treated our online spaces like shared gardens? Something to tend, rather than something to win.",
    ],
    time: "08:15",
    minutes: 3,
  },
  {
    id: "notice-again",
    author: "Sofia Reyes",
    username: "sofiareyes",
    subject: "Everyday observations",
    title: "The things we learn to notice again.",
    paragraphs: [
      "A familiar walk, taken in the other direction. The name of a tree I’ve passed a hundred times. A conversation that lasted longer because neither of us looked at a screen.",
      "A short list of ordinary things, recorded here so they don’t disappear.",
    ],
    time: "07:38",
    minutes: 1,
  },
];

export const sampleMembers = [
  { name: "Ada Morgan", username: "adamorgan", note: "Building things, one page at a time." },
  { name: "Theo Park", username: "theopark", note: "Notes from the space between projects." },
  { name: "Nina Ellis", username: "ninaellis", note: "Reading slowly. Writing occasionally." },
];

export const sampleActivity = [
  { name: "Maya Chen", text: "wrote a new field note", time: "09:42" },
  { name: "Oliver Brooks", text: "shared a reflection", time: "08:15" },
  { name: "Sofia Reyes", text: "added to the daily page", time: "07:38" },
];
