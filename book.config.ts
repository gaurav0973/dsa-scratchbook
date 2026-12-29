// ✦ Personalise your scratchbook here ✦

export const bookConfig = {
  owner: "Maurya",
  title: "DSA Scratchbook",
  startedOn: "Dec 2026",
  coverLine: "one problem a day keeps the rejection away",

  // The challenge spread, after the revision board. Remove this block to hide it.
  challenge: {
    start: "2027-01-01",
    days: 45,
    perDay: 4,
    dates: [
      { what: "start post", date: "2027-01-01" },
      { what: "last day friends can join", date: "2027-01-10" },
      { what: "last day, finish post", date: "2027-02-14" },
      { what: "submit links, from 15 feb", date: "2027-02-17" },
      { what: "winners", date: "2027-03-01" },
    ],
  } as import("./lib/types").Challenge | undefined,

  // Chapter order. A problem whose "topic" is not listed here still shows up,
  // as a chapter after these. Colour is optional (pastel picked otherwise).
  topics: [
    { name: "Basics" },
    { name: "Sorting" },
    { name: "Arrays" },
    { name: "Binary Search" },
    { name: "Strings" },
    { name: "Linked List" },
    { name: "Recursion" },
    { name: "Bit Manipulation" },
    { name: "Stack & Queue" },
    { name: "Sliding Window & Two Pointers" },
    { name: "Heaps" },
    { name: "Greedy" },
    { name: "Binary Trees" },
    { name: "BST" },
    { name: "Graphs" },
    { name: "Dynamic Programming" },
    { name: "Tries" },
  ] as { name: string; color?: string }[],
};
