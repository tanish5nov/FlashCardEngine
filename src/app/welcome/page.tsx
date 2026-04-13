import { BookOpen, Layers3, Sparkles, TimerReset } from "lucide-react";
import { WelcomeForm } from "@/components/welcome-form";

const points = [
  {
    title: "Smarter PDF ingestion",
    copy: "Sections, definitions, examples, and formulas are separated before card generation.",
    icon: Layers3,
  },
  {
    title: "Study that adapts",
    copy: "Cards fade when you know them and come back sooner when you miss them.",
    icon: TimerReset,
  },
  {
    title: "A real workspace",
    copy: "Revisit old decks, track mastery, and continue from where you stopped.",
    icon: BookOpen,
  },
];

export default function WelcomePage() {
  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="glass-card relative overflow-hidden rounded-[2rem] p-8 sm:p-12">
          <div className="absolute right-[-5rem] top-[-6rem] h-60 w-60 rounded-full bg-[var(--accent-soft)] blur-3xl" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--card-strong)] px-4 py-2 text-sm font-medium">
              <Sparkles className="size-4 text-[var(--accent)]" />
              Long-term retention over passive rereading
            </div>

            <h1 className="section-title mt-6 max-w-2xl text-5xl font-semibold leading-[1.05] sm:text-6xl">
              Turn a static PDF into a living study system.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--muted-foreground)]">
              Retainr is a flashcard engine designed around active recall, spaced repetition,
              and a real deck library you can return to every day.
            </p>

            <div className="mt-10 grid gap-4">
              {points.map((point) => {
                const Icon = point.icon;
                return (
                  <div
                    key={point.title}
                    className="rounded-[1.5rem] border border-[var(--border)] bg-white/65 px-5 py-5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <p className="text-lg font-semibold">{point.title}</p>
                        <p className="fine-print mt-1">{point.copy}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="glass-card rounded-[2rem] p-8 sm:p-10">
          <p className="text-sm uppercase tracking-[0.24em] text-[var(--muted-foreground)]">
            Create your learner profile
          </p>
          <h2 className="section-title mt-4 text-4xl font-semibold">Start building memory, not clutter.</h2>
          <p className="fine-print mt-4 max-w-md">
            This lightweight profile keeps your decks, mastery stats, and review history attached
            to one workspace. No paid services required.
          </p>

          <div className="mt-8">
            <WelcomeForm />
          </div>
        </section>
      </div>
    </div>
  );
}
