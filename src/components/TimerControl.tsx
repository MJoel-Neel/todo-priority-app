import { Pause, Play, RotateCcw, Timer as TimerIcon } from "lucide-react";
import type { TimerCommand } from "../domain/actions";
import { formatTime, remainingSeconds } from "../domain/timer";
import type { Timer } from "../domain/types";
import { useNow } from "../hooks/useNow";

type Props = {
  timer: Timer;
  label: string;
  onCommand: (command: TimerCommand) => void;
};

export default function TimerControl({ timer, label, onCommand }: Props) {
  const running = timer.endsAt !== null;
  // Seuls les minuteurs en marche provoquent un nouvel affichage.
  const now = useNow(running);
  const remaining = remainingSeconds(timer, now);
  const finished = remaining === 0;

  return (
    <span className="inline-flex items-center gap-1">
      <span
        role="timer"
        aria-label={`Minuteur de « ${label} »`}
        className={`badge badge-sm font-mono gap-1 ${
          finished ? "badge-error motion-safe:animate-pulse" : "badge-primary badge-soft"
        }`}
      >
        <TimerIcon className="w-3 h-3" aria-hidden />
        {finished ? "Terminé !" : formatTime(remaining)}
      </span>
      {!finished && (
        <button
          type="button"
          className="btn btn-xs btn-square btn-ghost"
          aria-label={`${running ? "Mettre en pause" : "Démarrer"} le minuteur de « ${label} »`}
          onClick={() => onCommand(running ? "pause" : "start")}
        >
          {running ? <Pause className="w-3 h-3" aria-hidden /> : <Play className="w-3 h-3" aria-hidden />}
        </button>
      )}
      {(finished || remaining < timer.duration) && (
        <button
          type="button"
          className="btn btn-xs btn-square btn-ghost"
          aria-label={`Réinitialiser le minuteur de « ${label} »`}
          onClick={() => onCommand("reset")}
        >
          <RotateCcw className="w-3 h-3" aria-hidden />
        </button>
      )}
    </span>
  );
}
