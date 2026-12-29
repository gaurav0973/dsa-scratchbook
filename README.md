<div align="center">

<img src="app/icon.svg" width="112" alt="DSA Scratchbook logo: a smiling kraft paper notebook">

# Maurya's DSA Scratchbook

A flip-through 3D scrapbook of my DSA problems: question, links, handwritten notes, solutions and related problems.

**[Open the book](https://dsa-scratchbook.vercel.app)** · [All problems](https://dsa-scratchbook.vercel.app/problems)

<img src="app/opengraph-image.png" width="720" alt="Maurya's DSA Scratchbook: four problems a day keep the rejection away">

</div>

## Running it

```bash
npm run dev      # http://localhost:3000, picks up new problems on refresh
npm run build    # static build
```

## Playing with it

- **Drag a page** (grab anywhere, corners feel best) across the spine and let go. Flick to throw it.
- **Hover a corner** to lift it a little; click it to turn.
- Tap a page, swipe on mobile, or use ← → keys. `/` searches.
- The book rests still; only the pages move. Click the empty background for a heart burst.

How it works: resting pages are normal HTML (sharp, links clickable). When a page moves,
it is snapshotted (`html-to-image`) into a texture and turned as a bendable, lit, shadow-casting
sheet in three.js (`components/flip/FlipEngine.ts`), laid exactly over the HTML book.

## Revising with the book

| what | how |
| --- | --- |
| **Confidence stamps** | On a solution page, under *how did it go?*, stamp it 😎 nailed it / 🤔 shaky / 😵 redo. The stamp is inked on the page and the chapter's box takes its color. |
| **Revision reminders** | A stamp plans the next revision by itself (redo → 3 days, shaky → 7, nailed → 30); or pick 3d / 7d / 30d. Due problems get a *revise me!* sticker, and the *revision board* lists them. |
| **Hide solutions** | ⚙ settings → *hide solutions*: solution pages stay folded until you tap them, so you try first. |
| **Patterns** | On a problem page tap **+ pattern** and write any name (e.g. *two pointers*). Tap a pattern to see every problem that uses it. You can also list them in `info.json` as `"patterns"`. |
| **Bugs I made** | Every chapter ends with a *bugs I made* page: type a mistake (and pick the problem). `"mistakes"` in `info.json` shows up there too. |
| **Stats** | *the numbers* (solved per week, by difficulty, by chapter) and the *revision board*, right after the 45 days. |
| **Page-turn sound** | a soft paper rustle; switch it off in ⚙ settings. |

All of this is saved in this browser (localStorage). It won't move to another device by itself.

## Adding a problem

Every problem is **one spread**:

- **left page**: the problem statement, examples and constraints (typed, from `info.json`),
  your short-notes photo, and sticky notes for *similar concept* problems and the *key idea*.
- **right page**: all your solution photos, auto-arranged to fit the page (any number;
  past 9 the rest open from a "+N more" note). Tap any photo to zoom and flip through them.

Make a folder in `public/problems/` (folder name = URL: `/#majority-element`) with:

| file | what it becomes |
| --- | --- |
| `info.json` | statement, examples, constraints, links, idea, related problems (copy `_template/info.json`) |
| `notes.jpg` (`notes-2.jpg` …) | the short-notes photo on the left page |
| `solution-1.jpg`, `solution-2.jpg` … | the solution photos on the right page, in number order |

Any image type works (png / jpg / webp …). Folders starting with `_` are ignored.
Mark a similar problem as done with `"done": true` in its `related` entry.

### Search engines and AI assistants

Every problem also gets a plain page at `/problems/<folder name>`, listed on `/problems`, in `sitemap.xml` and in `llms.txt`.
These come from `info.json` by themselves. Photos can't be read as text, so type the solution too:

```json
"idea": "one sentence with the key insight",
"approach": ["first step", "second step"]
```

If the site moves to another domain, change `SITE` in `lib/seo.ts`.

## Commit45 challenge

The book is a planner for takeUforward's Commit45 (1 Jan to 14 Feb 2027, 4 problems a day). All 45 days are already in it:

- **Day spread**: the day and its date on the left, four slots on the right. A slot shows the problem's photo and points once it is solved. The problems of a day come right after it.
- **Week tabs** on top of the book, **day N** in the toolbar (or **t**) for today, `/#day-5` for a link to a day.
- **45 days** and **the score**: every day at a glance, my points, and the dates that matter.
- **Topics** are at the back: every problem again, by topic, with the bugs I made.

A problem moves into its day when its `info.json` has:

```json
"commit45": { "day": 5, "solved": "2027-01-05" }
```

Solved on its own day = 20 points, later = 15. It is my own count; the real score is on takeUforward. The line on a day page comes from `days.json` (`{ "5": "binary search finally clicked" }`). Dates are in `book.config.ts`.
The challenge is run from `Desktop/striver-45`: its `challenge.py` makes the problem's folder and fills all of this in.

## Chapters

The `topic` in `info.json` decides the topic chapter at the back. Chapter order and colours are in `book.config.ts`
(also your name, cover line, the links at the top of the page, etc.). Inside a chapter, problems sort by `order`, then `date`.

## Logo, name and share image

The tab name, page descriptions and installed-app name are built from `owner`, `title` and `challenge` in `book.config.ts`. The images are plain files:

| file | where it shows |
| --- | --- |
| `app/icon.svg` | the browser tab, and the top of this README (the master logo) |
| `app/favicon.ico` | the browser tab where SVG icons don't work |
| `app/apple-icon.png` | the iPhone and iPad home screen (180 × 180) |
| `public/icons/` | the installed app on Android and desktop, set in `app/manifest.ts` |
| `app/opengraph-image.png` | the preview card when the link is shared (1200 × 630); its alt text is in `opengraph-image.alt.txt` |

Changing `icon.svg` does not redraw the others, and the name and motto on the share image are part of the picture. If the logo, name or motto changes, export those files again.
