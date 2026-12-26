import { useState } from "react";
import { AREA_LABELS, LEVEL_LABELS } from "@/data/labels";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PHASE_LABELS, POSES, type Pose } from "@/data/poses";
import { posesFor, similarPoses, type FlowOptions } from "@/lib/flow";

interface Props {
  open: boolean;
  replacing: Pose | null;
  options: FlowOptions;
  used: ReadonlySet<string>;
  onChoose: (poseId: string) => void;
  onClose: () => void;
}

export function PosePicker({ open, replacing, onClose, ...rest }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex h-[85dvh] flex-col gap-3 p-4 sm:h-[70vh] sm:p-6">
        <DialogTitle>{replacing ? `Swap ${replacing.name}` : "Add a pose"}</DialogTitle>
        <DialogDescription>
          {replacing ? "Closest matches first. Search to see every pose." : "Search by name, or scroll the whole library."}
        </DialogDescription>
        <PoseList replacing={replacing} {...rest} />
      </DialogContent>
    </Dialog>
  );
}

function PoseList({ replacing, options, used, onChoose }: Omit<Props, "open" | "onClose">) {
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const suggested = replacing ? similarPoses(replacing, options, used) : [];
  const source = !term && suggested.length > 0 ? suggested : POSES.filter((p) => p.id !== replacing?.id);
  const matches = term
    ? source.filter((p) => `${p.name} ${p.sanskrit} ${PHASE_LABELS[p.phase]} ${p.focus.join(" ")}`.toLowerCase().includes(term))
    : source;
  const suitable = new Set(posesFor(options).map((p) => p.id));
  return (
    <>
      <Input type="search" autoFocus value={search} onChange={(e) => setSearch(e.target.value)}
        placeholder="Tree, twist, hips…" aria-label="Search poses" />
      <ul className="-mx-2 flex-1 overflow-y-auto">
        {matches.map((p) => {
          const strain = p.avoid.filter((a) => options.avoid.includes(a)).map((a) => AREA_LABELS[a].toLowerCase());
          return (
            <li key={p.id}>
              <button type="button" onClick={() => onChoose(p.id)}
                className="w-full rounded-md px-2 py-2.5 text-left hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{p.name}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">{PHASE_LABELS[p.phase]}</span>
                </span>
                <span className="block text-sm text-muted-foreground">
                  {LEVEL_LABELS[p.level]}{used.has(p.id) && ", already in this flow"}
                </span>
                {!suitable.has(p.id) && (
                  <span className="block text-sm text-destructive">
                    {strain.length > 0 ? `Works your ${strain.join(" and ")}` : "Above the level you chose"}
                  </span>
                )}
              </button>
            </li>
          );
        })}
        {matches.length === 0 && <li className="p-4 text-center text-muted-foreground">No pose matches “{search}”.</li>}
      </ul>
    </>
  );
}
