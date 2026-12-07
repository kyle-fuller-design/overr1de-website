type Props = {
  ratio: number;
  visible: boolean;
};

export default function ApplyProgress({ ratio, visible }: Props) {
  if (!visible) return null;

  const percent = Math.round(Math.min(1, Math.max(0, ratio)) * 100);

  return (
    <div className="w-full">
      <p className="sr-only" aria-live="polite">
        Application progress {percent} percent
      </p>
      <div
        className="h-[3px] w-full overflow-hidden rounded-[1px] bg-[#1b1d21]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Application progress"
      >
        <div
          className="h-full rounded-[1px] bg-ice transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
