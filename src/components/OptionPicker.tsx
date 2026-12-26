import { AREA_LABELS, FOCUS_LABELS, LEVEL_LABELS } from "@/data/labels";
import { AREAS, FOCUSES, LEVELS } from "@/data/poses";
import type { FlowOptions } from "@/lib/flow";
import { cn } from "@/lib/utils";

const MINUTES = [10, 20, 30, 45, 60, 75];

interface Props {
  value: FlowOptions;
  onChange: (value: FlowOptions) => void;
  /** Spread the choices into single rows once the screen is wide enough. */
  wide?: boolean;
}

export function OptionPicker({ value, onChange, wide }: Props) {
  const set = (patch: Partial<FlowOptions>) => onChange({ ...value, ...patch });
  return (
    <div className="space-y-5">
      <Choices legend="Time" name="minutes" options={MINUTES} selected={value.minutes}
        label={(m) => <>{m}{" "}<span className="text-xs">min</span></>}
        onSelect={(minutes) => set({ minutes })} className={cn("grid-cols-3", wide && "sm:grid-cols-6")} />
      <Choices legend="Level" name="level" options={LEVELS} selected={value.level}
        label={(l) => LEVEL_LABELS[l]} onSelect={(level) => set({ level })} className="grid-cols-3" />
      <Choices legend="Focus" name="focus" options={FOCUSES} selected={value.focus}
        label={(f) => FOCUS_LABELS[f]} onSelect={(focus) => set({ focus })} className={cn("grid-cols-3", wide && "sm:grid-cols-5")} />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">
          Go easy on <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className={cn("grid grid-cols-2 gap-1.5", wide && "sm:grid-cols-4")}>
          {AREAS.map((area) => (
            <Chip key={area} type="checkbox" name="avoid" checked={value.avoid.includes(area)}
              onChange={() => set({ avoid: AREAS.filter((a) => (a === area) !== value.avoid.includes(a)) })}>
              {AREA_LABELS[area]}
            </Chip>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function Choices<T extends string | number>({ legend, name, options, selected, label, onSelect, className }: {
  legend: string; name: string; options: readonly T[]; selected: T;
  label: (option: T) => React.ReactNode; onSelect: (option: T) => void; className: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className={cn("grid gap-1.5", className)}>
        {options.map((option) => (
          <Chip key={option} type="radio" name={name} checked={option === selected} onChange={() => onSelect(option)}>
            {label(option)}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}

function Chip({ children, ...input }: React.ComponentProps<"input">) {
  return (
    <label className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-input bg-card px-1 text-center text-sm font-medium leading-tight transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2">
      <input {...input} className="absolute inset-0 z-10 cursor-pointer opacity-0" />
      <span>{children}</span>
    </label>
  );
}
