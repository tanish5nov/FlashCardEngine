import { UploadDeckForm } from "@/components/upload-deck-form";

const notes = [
  "Digital PDFs work best. OCR-heavy scans may need cleanup.",
  "Deck generation uses local Ollama when available and falls back to deterministic card rules.",
  "The system aims for definitions, concepts, examples, and formulas rather than shallow one-line cards.",
];

export default function UploadPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          New deck
        </p>
        <h2 className="section-title mt-3 text-4xl font-semibold">Turn a PDF into a study-ready deck.</h2>
        <p className="fine-print mt-4 max-w-xl">
          The pipeline extracts source text, separates sections intelligently, creates candidate
          learning points, and generates cards you can keep refining over time.
        </p>

        <div className="mt-8">
          <UploadDeckForm />
        </div>
      </section>

      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Quality guardrails
        </p>
        <div className="mt-4 space-y-4">
          {notes.map((note, index) => (
            <div key={note} className="rounded-[1.5rem] bg-[var(--card-strong)] p-5">
              <p className="text-sm uppercase tracking-[0.22em] text-[var(--accent)]">
                0{index + 1}
              </p>
              <p className="mt-3 text-lg leading-8 text-[var(--muted-foreground)]">{note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
