import { useState } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Minus, NotebookPen, Plus, Repeat, X } from "lucide-react";
import { toast } from "sonner";
import { PosePicker } from "@/components/PosePicker";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PHASE_LABELS, getPose } from "@/data/poses";
import {
  MAX_HOLD, MAX_NOTE, MAX_STEPS, MIN_HOLD, clampHold, formatClock, makeStep, type Flow, type FlowStep,
} from "@/lib/flow";
import { cn } from "@/lib/utils";

interface Props {
  flow: Flow;
  onChange: (flow: Flow) => void;
}

type Picking = { mode: "add" } | { mode: "swap"; step: FlowStep };

export function FlowEditor({ flow, onChange }: Props) {
  const [picking, setPicking] = useState<Picking | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const { steps } = flow;
  const setSteps = (next: FlowStep[]) => onChange({ ...flow, steps: next });
  const patch = (id: string, change: Partial<FlowStep>) =>
    setSteps(steps.map((s) => (s.id === id ? { ...s, ...change } : s)));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const index = (id: unknown) => steps.findIndex((s) => s.id === id);
    setSteps(arrayMove(steps, index(active.id), index(over.id)));
  };

  const remove = (step: FlowStep) => {
    setSteps(steps.filter((s) => s.id !== step.id));
    toast(`${getPose(step.poseId).name} removed`, { action: { label: "Undo", onClick: () => onChange(flow) } });
  };

  const choose = (poseId: string) => {
    if (picking?.mode === "swap") {
      patch(picking.step.id, { poseId, seconds: getPose(poseId).seconds });
    } else {
      // New poses go before the closing rest, which is where people expect them.
      const last = steps[steps.length - 1];
      const at = last && getPose(last.poseId).phase === "rest" && getPose(poseId).phase !== "rest" ? steps.length - 1 : steps.length;
      setSteps([...steps.slice(0, at), makeStep(poseId), ...steps.slice(at)]);
      toast(`${getPose(poseId).name} added`);
    }
    setPicking(null);
  };

  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={steps} strategy={verticalListSortingStrategy}>
          <ol aria-label="Poses" className="overflow-hidden rounded-lg border bg-card">
            {steps.map((step, i) => {
              const { phase } = getPose(step.poseId);
              const startsPhase = i === 0 || getPose(steps[i - 1].poseId).phase !== phase;
              return (
                <StepRow key={step.id} step={step} heading={startsPhase ? PHASE_LABELS[phase] : null}
                  onPatch={(change) => patch(step.id, change)} onRemove={() => remove(step)}
                  onSwap={() => setPicking({ mode: "swap", step })} />
              );
            })}
            {steps.length === 0 && <li className="p-6 text-center text-muted-foreground">No poses yet. Add one to begin.</li>}
          </ol>
        </SortableContext>
      </DndContext>
      <Button variant="outline" className="mt-3 w-full" disabled={steps.length >= MAX_STEPS}
        onClick={() => setPicking({ mode: "add" })}>
        <Plus /> Add a pose
      </Button>
      <PosePicker open={picking !== null} replacing={picking?.mode === "swap" ? getPose(picking.step.poseId) : null}
        options={flow.options} used={new Set(steps.map((s) => s.poseId))}
        onChoose={choose} onClose={() => setPicking(null)} />
    </div>
  );
}

function StepRow({ step, heading, onPatch, onRemove, onSwap }: {
  step: FlowStep; heading: string | null;
  onPatch: (change: Partial<FlowStep>) => void; onRemove: () => void; onSwap: () => void;
}) {
  const pose = getPose(step.poseId);
  const [noteOpen, setNoteOpen] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: step.id });
  const iconButton = "flex h-11 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-10";
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative border-b bg-card last:border-b-0", isDragging && "z-10 shadow-lg")}>
      {heading && <h3 className="border-b bg-muted px-4 py-1.5 text-sm font-semibold text-primary">{heading}</h3>}
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-1 px-1 py-2 sm:grid-cols-[auto_1fr_auto_auto] sm:px-2">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
          aria-label={`Move ${pose.name}`} className={cn(iconButton, "row-span-2 cursor-grab touch-none sm:row-span-1")}>
          <GripVertical className="h-5 w-5" />
        </button>
        <div className="min-w-0 py-1">
          <p className="font-semibold leading-snug">{pose.name}</p>
          {pose.sanskrit && <p className="truncate text-sm text-muted-foreground">{pose.sanskrit}</p>}
        </div>
        <div className="col-start-2 row-start-2 flex items-center sm:col-start-3 sm:row-start-1">
          <button type="button" className={iconButton} aria-label={`Shorten ${pose.name}`} disabled={step.seconds <= MIN_HOLD}
            onClick={() => onPatch({ seconds: clampHold(step.seconds - 5) })}><Minus className="h-4 w-4" /></button>
          <span className="w-12 text-center font-medium tabular-nums" aria-label={`Hold ${step.seconds} seconds`}>{formatClock(step.seconds)}</span>
          <button type="button" className={iconButton} aria-label={`Lengthen ${pose.name}`} disabled={step.seconds >= MAX_HOLD}
            onClick={() => onPatch({ seconds: clampHold(step.seconds + 5) })}><Plus className="h-4 w-4" /></button>
          <span className="w-16 pl-1 text-sm text-muted-foreground">{pose.sided && "each side"}</span>
        </div>
        <div className="col-start-3 row-span-2 row-start-1 flex sm:col-start-4 sm:row-span-1">
          <button type="button" className={cn(iconButton, step.note && "text-primary")} aria-expanded={noteOpen}
            aria-label={`Note for ${pose.name}`} onClick={() => setNoteOpen(!noteOpen)}><NotebookPen className="h-4 w-4" /></button>
          <button type="button" className={iconButton} aria-label={`Swap ${pose.name}`} onClick={onSwap}><Repeat className="h-4 w-4" /></button>
          <button type="button" className={iconButton} aria-label={`Remove ${pose.name}`} onClick={onRemove}><X className="h-4 w-4" /></button>
        </div>
      </div>
      {noteOpen ? (
        <div className="px-3 pb-3 sm:pl-14">
          <Textarea autoFocus value={step.note} maxLength={MAX_NOTE} rows={2} aria-label={`Note for ${pose.name}`}
            placeholder="Your cue, a prop, a variation…" onChange={(e) => onPatch({ note: e.target.value })} />
        </div>
      ) : step.note && <p className="px-3 pb-3 text-sm sm:pl-14">{step.note}</p>}
    </li>
  );
}
