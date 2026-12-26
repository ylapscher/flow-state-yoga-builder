import { useState } from "react";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/yoga-hero.jpg";
import { OptionPicker } from "@/components/OptionPicker";
import { Button } from "@/components/ui/button";
import { readDraft, writeDraft } from "@/lib/draft";
import { DEFAULT_OPTIONS } from "@/lib/flow";
import { generateFlow, randomSeed } from "@/lib/generateFlow";

export default function Landing() {
  const navigate = useNavigate();
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [draft] = useState(readDraft);

  const create = () => {
    if (draft && !window.confirm(`Replace the flow you were building, “${draft.name || "Untitled"}”?`)) return;
    writeDraft(generateFlow(options, randomSeed()));
    navigate("/build");
  };

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={heroImage} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_30%] lg:left-1/4 lg:w-3/4" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-background/95 via-background/80 to-background/60 lg:bg-gradient-to-r lg:from-background lg:from-35% lg:via-background/70 lg:to-transparent" />
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-14">
          <div className="max-w-lg">
            <h1 className="text-balance text-4xl font-bold leading-tight sm:text-5xl">A yoga class that fits the time you have</h1>
            <p className="mt-3 text-pretty text-lg">
              Pick your time, level and focus. Get a properly sequenced class, then follow along hands-free or make it your own.
            </p>
            <form className="mt-6 rounded-xl border bg-card p-4 shadow-card sm:p-6"
              onSubmit={(e) => { e.preventDefault(); create(); }}>
              <OptionPicker wide value={options} onChange={setOptions} />
              <Button type="submit" size="lg" className="mt-6 h-12 w-full text-base">Create my flow</Button>
              <p className="mt-3 text-center text-sm text-muted-foreground">Free, no account needed.</p>
            </form>
            {draft && (
              <Button variant="link" className="mt-2 h-auto whitespace-normal px-0" onClick={() => navigate("/build")}>
                Continue “{draft.name || "Untitled"}”
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:gap-16 md:py-20">
        <div>
          <h2 className="text-3xl font-bold">Practicing at home</h2>
          <p className="mt-3 text-lg text-muted-foreground">
            Press play and put your phone down. A voice talks you into each pose, tells you when to switch sides and moves
            on by itself. Your screen stays on until Savasana.
          </p>
        </div>
        <div>
          <h2 className="text-3xl font-bold">Teaching a class</h2>
          <p className="mt-3 text-lg text-muted-foreground">
            Start from a balanced plan instead of a blank page. Swap and reorder poses, add your own cues, print a class
            sheet, or send students a link they can practice from.
          </p>
        </div>
      </section>

      <section className="border-t bg-card">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <h2 className="max-w-xl text-3xl font-bold">Every class has a beginning, a middle and a rest</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {SHAPE.map(([title, body]) => (
              <li key={title} className="border-t-2 border-primary pt-3">
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 max-w-2xl text-muted-foreground">
            Poses above your level are left out, and so are the ones that load any area you ask to go easy on.
          </p>
        </div>
      </section>
    </>
  );
}

const SHAPE = [
  ["Arrive", "Settle in and find your breath."],
  ["Warm up", "Wake up your spine and joints, from the floor to your feet."],
  ["Build and peak", "Standing poses, then your most demanding shape once you're warm."],
  ["Cool down", "Back to the floor for longer, quieter stretches."],
  ["Rest", "Savasana, every time."],
];
