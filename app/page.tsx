import Book from "@/components/Book";
import { loadBook } from "@/lib/content";

// Reads public/problems/* at build time (and on every refresh in `npm run dev`).
export default function Home() {
  const data = loadBook();
  return (
    <main>
      <Book data={data} />
    </main>
  );
}
