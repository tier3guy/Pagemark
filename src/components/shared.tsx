import type { ReactNode } from "react";
import { I } from "./icons";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { ShimmerButton } from "./magicui/shimmer-button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { refs } from "@/lib/engine";
export function Modal({
  title,
  hint,
  children,
  close,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="modal">
        <div className="pr-6">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={hint ? "mt-2" : "sr-only"}>
            {hint || title}
          </DialogDescription>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function Toggle({
  on,
  set,
  label,
}: {
  on: boolean;
  set: (on: boolean) => void;
  label: string;
}) {
  return (
    <label className="toggle between">
      <span>{label}</span>
      <Switch aria-label={label} checked={on} onCheckedChange={set} />
    </label>
  );
}
export function Primary({
  children,
  click,
  disabled = false,
}: {
  children: ReactNode;
  click: () => void;
  disabled?: boolean;
}) {
  return (
    <ShimmerButton
      background="var(--brand)"
      shimmerColor="#e0e8ff"
      shimmerSize="1.5px"
      borderRadius="7px"
      shimmerDuration="5.8s"
      className="action"
      onClick={click}
      disabled={disabled}
    >
      {children}
    </ShimmerButton>
  );
}
export function Search({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (s: string) => void;
  placeholder: string;
}) {
  return (
    <div className="search">
      <I name="search" />
      <input
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {value && (
        <button onClick={() => set("")} aria-label="Clear search">
          <I name="close" />
        </button>
      )}
    </div>
  );
}
export function RefLink({ id, url }: { id: string; url?: string }) {
  const r = refs[id];
  if (!r) return null;
  return (
    <div className="ref">
      <a href={url || r.link} target="_blank" rel="noreferrer">
        {r.title}
      </a>
      <small>
        {r.credit || r.author + " · " + r.site}
        {!r.checked && " · Link unverified"}
      </small>
      {r.license && (
        <a href={r.license} target="_blank" rel="noreferrer">
          Licence
        </a>
      )}
    </div>
  );
}
export function Formula({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\^\(-?\d+\))/)
        .map((v, i) => (i % 2 ? <sup key={i}>{v.slice(2, -1)}</sup> : v))}
    </>
  );
}
export function Save({ on, click }: { on: boolean; click: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={on ? "Remove bookmark" : "Bookmark question"}
      aria-pressed={on}
      onClick={click}
    >
      <I name="saved" className={on ? "accent" : ""} size={21} fill={on} />
    </Button>
  );
}
