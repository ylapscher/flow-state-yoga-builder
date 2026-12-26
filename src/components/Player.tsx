import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPose } from "@/data/poses";
import { formatClock, formatMinutes, type Flow } from "@/lib/flow";
import { canSpeak, chime, hush, keepAwake, speak, unlockSound } from "@/lib/sound";
import { usePlayer } from "@/lib/usePlayer";

interface Props {
  flow: Flow;
  onExit: () => void;
  /** Called once when the flow ends, with the seconds actually practiced. */
  onFinish: (seconds: number) => void;
}

export function Player({ flow, onExit, onFinish }: Props) {
  const player = usePlayer(flow.steps);
  const { playing, segment, segmentIndex, stepIndex, finished, play, pause, skip, practicedSeconds } = player;
  const [started, setStarted] = useState(false);
  const [voice, setVoice] = useState(canSpeak);
  const voiceOn = useRef(voice);
  useEffect(() => { voiceOn.current = voice; }, [voice]);
  const announced = useRef(-1);
  const reported = useRef(false);

  useEffect(() => (started && !finished ? keepAwake() : undefined), [started, finished]);
  useEffect(() => hush, []);

  // Say each part once, when it begins.
  useEffect(() => {
    if (!started || !segment || segment.kind === "hold" || announced.current === segmentIndex) return;
    announced.current = segmentIndex;
    chime();
    if (!voiceOn.current) return;
    if (segment.kind === "switch") speak("Switch sides.");
    else {
      const pose = getPose(flow.steps[segment.stepIndex].poseId);
      speak(`${pose.name}. ${pose.cue}${pose.sided ? " First side." : ""}`);
    }
  }, [started, segment, segmentIndex, flow.steps]);

  useEffect(() => {
    if (!finished || reported.current) return;
    reported.current = true;
    chime(3);
    if (voiceOn.current) speak("Your practice is complete. Thank you.");
    onFinish(practicedSeconds());
  }, [finished, onFinish, practicedSeconds]);

  const toggle = () => {
    if (playing) { pause(); hush(); } else play();
  };
  const jump = (by: 1 | -1) => {
    hush();
    announced.current = -1;
    skip(by);
  };

  const onKey = (e: KeyboardEvent) => {
    if (!started || finished || e.metaKey || e.ctrlKey || e.altKey) return;
    // Space already presses whichever button has focus.
    if (e.key === " " && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); toggle(); }
    if (e.key === "ArrowRight") jump(1);
    if (e.key === "ArrowLeft") jump(-1);
  };
  // Re-attached each render, so it always sees the current state.
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const voiceButton = canSpeak && (
    <Button variant="ghost" aria-pressed={voice} onClick={() => { if (voice) hush(); setVoice(!voice); }}>
      {voice ? <Volume2 /> : <VolumeX />} Voice {voice ? "on" : "off"}
    </Button>
  );

  if (!started) {
    return (
      <Screen onExit={onExit}>
        <div className="m-auto max-w-md text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">{flow.name || "Your flow"}</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {formatMinutes(player.total)}, {flow.steps.length} poses. Poses change by themselves, so you can put your device down.
          </p>
          <Button size="lg" className="mt-8 h-14 w-full text-lg" autoFocus
            onClick={() => { unlockSound(); setStarted(true); play(); }}>
            <Play /> Begin
          </Button>
          <div className="mt-3">{voiceButton}</div>
        </div>
      </Screen>
    );
  }

  if (finished || !segment) {
    return (
      <Screen onExit={onExit}>
        <div className="m-auto max-w-md text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">Practice complete</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            You practiced for {formatMinutes(practicedSeconds())}. Take a moment before you get up.
          </p>
          <Button size="lg" className="mt-8" onClick={onExit}>Done</Button>
        </div>
      </Screen>
    );
  }

  const step = flow.steps[stepIndex];
  const pose = getPose(step.poseId);
  const nextStep = flow.steps[stepIndex + 1];
  const left = segment.end - player.elapsed;
  const status = segment.kind === "move" ? "Move into" : segment.kind === "switch" ? "Switch sides"
    : segment.side === 1 ? "First side" : segment.side === 2 ? "Second side" : "Hold";

  return (
    <Screen onExit={onExit} actions={voiceButton}>
      <div className="m-auto w-full max-w-2xl py-4 text-center">
        <p className="text-lg font-semibold text-primary">{status}</p>
        <h1 aria-live="polite" className="mt-1 text-balance text-4xl font-bold sm:text-6xl">{pose.name}</h1>
        {pose.sanskrit && <p className="mt-2 text-muted-foreground">{pose.sanskrit}</p>}
        <p role="timer" className="my-6 text-7xl font-bold tabular-nums text-primary sm:my-8 sm:text-8xl">{formatClock(left)}</p>
        <p className="mx-auto max-w-xl text-pretty text-lg leading-relaxed sm:text-xl">{pose.cue}</p>
        {step.note && <p className="mx-auto mt-4 max-w-xl rounded-md bg-accent px-4 py-3 text-lg">{step.note}</p>}
      </div>
      <div className="mx-auto w-full max-w-2xl">
        <p className="mb-4 text-center text-muted-foreground">
          {nextStep ? <>Next: <span className="font-semibold text-foreground">{getPose(nextStep.poseId).name}</span></> : "Last pose"}
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button variant="outline" className="h-14 w-14 rounded-full" aria-label="Previous pose" onClick={() => jump(-1)}><SkipBack /></Button>
          <Button className="h-20 w-20 rounded-full [&_svg]:size-8" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button variant="outline" className="h-14 w-14 rounded-full" aria-label="Next pose" onClick={() => jump(1)}><SkipForward /></Button>
        </div>
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-border" role="progressbar" aria-label="Class progress"
          aria-valuenow={Math.round((player.elapsed / player.total) * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-primary" style={{ width: `${(player.elapsed / player.total) * 100}%` }} />
        </div>
        <p className="mt-2 flex justify-between text-sm tabular-nums text-muted-foreground">
          <span>Pose {stepIndex + 1} of {flow.steps.length}</span>
          <span>{formatClock(player.total - player.elapsed)} left</span>
        </p>
      </div>
    </Screen>
  );
}

function Screen({ children, actions, onExit }: { children: React.ReactNode; actions?: React.ReactNode; onExit: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col bg-background px-5 pb-6 pt-3">
      <div className="flex h-11 items-center justify-between">
        <Button variant="ghost" onClick={onExit}><X /> Exit</Button>
        {actions}
      </div>
      {children}
    </main>
  );
}
