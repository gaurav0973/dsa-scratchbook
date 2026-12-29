export type Difficulty = "Easy" | "Medium" | "Hard";

export interface LinkItem {
  label: string;
  url: string;
}

export interface RelatedItem {
  title: string;
  url?: string;
  done?: boolean;
  note?: string;
  difficulty?: Difficulty;
}

export interface Img {
  src: string;
  w: number;
  h: number;
}

export interface Example {
  input: string;
  output: string;
  note?: string;
}

export interface Problem {
  slug: string;
  title: string;
  topic: string;
  difficulty?: Difficulty;
  number?: number; // e.g. LeetCode number
  date?: string;
  idea?: string; // one-line key insight
  approach: string[]; // the solution in typed steps, shown on /problems/<slug>
  statement?: string; // problem statement (blank line = new paragraph)
  examples: Example[];
  constraints: string[];
  tags: string[];
  patterns: string[]; // techniques, e.g. "Moore's voting"
  mistakes: string[]; // bugs you made, shown on the chapter's "bugs I made" page
  links: LinkItem[];
  complexity?: { time?: string; space?: string };
  related: RelatedItem[];
  question: Img[];
  notes: Img[];
  solution: Img[];
  order?: number;
  commit45?: { day: number; solved: string }; // challenge day, and the date it was solved
  seq: number; // running number in the book (1, 2, 3 ...)
}

export interface Challenge {
  name: string;
  hashtag: string;
  start: string;
  days: number;
  perDay: number;
  dates: { what: string; date: string }[];
}

export interface Topic {
  name: string;
  color: string;
  num: number;
}

/** seven challenge days; `label` is its dates */
export interface Week {
  num: number;
  color: string;
  label: string;
  page: number;
}

export type PageDesc =
  | { kind: "cover" }
  | { kind: "insideCover" }
  | { kind: "index"; entries: IndexEntry[]; part: number; parts: number }
  | { kind: "topicTitle"; topic: Topic; count: number }
  | { kind: "topicGrid"; topic: Topic; problems: Problem[]; startPage: number[] }
  | { kind: "problem"; p: Problem; color: string } // left page
  | { kind: "solution"; p: Problem; color: string } // right page
  | { kind: "stats"; part: 1 | 2 } // 1 = charts, 2 = revision board
  | { kind: "challenge"; part: 1 | 2 } // 1 = the days, 2 = points and dates
  | { kind: "day"; side: "left" | "right"; day: number; week: Week; problems: Problem[]; line?: string }
  | { kind: "mistakes"; topic: Topic; problems: Problem[] }
  | { kind: "filler"; seed: string }
  | { kind: "backInner" }
  | { kind: "backCover" };

export type IndexEntry =
  | { type: "week"; label: string; page: number; color: string; num: number }
  | { type: "topic"; label: string; page: number; color: string; num: number }
  | { type: "problem"; label: string; page: number; difficulty?: Difficulty; seq: number };

export interface BookData {
  pages: PageDesc[];
  problems: Problem[];
  topics: Topic[];
  challenge?: Challenge;
  weeks: Week[];
  dayPages: number[]; // page of day 1, day 2 ...
  owner: string;
  title: string;
  startedOn: string;
  coverLine: string;
  links: LinkItem[];
}
