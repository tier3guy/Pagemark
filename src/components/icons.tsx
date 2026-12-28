import { HugeiconsIcon } from "@hugeicons/react";
import {
  Bookmark02Icon,
  Settings02Icon,
  Search01Icon,
  Cancel01Icon,
  Tick02Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  FilterHorizontalIcon,
  Clock01Icon,
  Timer01Icon,
  Flag02Icon,
  GlobalIcon,
  CalculatorIcon,
  Brain01Icon,
  LanguageSquareIcon,
  ComputerIcon,
  BarChartIcon,
  Wallet01Icon,
  KeyboardIcon,
  GridViewIcon,
  ShuffleIcon,
  RepeatIcon,
  PlayIcon,
  Calendar03Icon,
  RefreshIcon,
  CheckmarkCircle02Icon,
  AlertCircleIcon,
  Download01Icon,
  DiceIcon,
  BookOpen01Icon,
  Menu02Icon,
  Analytics01Icon,
} from "@hugeicons/core-free-icons";
const icons = {
  saved: Bookmark02Icon,
  settings: Settings02Icon,
  search: Search01Icon,
  close: Cancel01Icon,
  check: Tick02Icon,
  down: ArrowDown01Icon,
  up: ArrowUp01Icon,
  options: FilterHorizontalIcon,
  clock: Clock01Icon,
  timer: Timer01Icon,
  flag: Flag02Icon,
  GA: GlobalIcon,
  QA: CalculatorIcon,
  GI: Brain01Icon,
  EN: LanguageSquareIcon,
  CK: ComputerIcon,
  ST: BarChartIcon,
  FE: Wallet01Icon,
  DEST: KeyboardIcon,
  topics: GridViewIcon,
  mix: ShuffleIcon,
  errors: RepeatIcon,
  play: PlayIcon,
  calendar: Calendar03Icon,
  reset: RefreshIcon,
  correct: CheckmarkCircle02Icon,
  alert: AlertCircleIcon,
  download: Download01Icon,
  dice: DiceIcon,
  book: BookOpen01Icon,
  menu: Menu02Icon,
  progress: Analytics01Icon,
};
export function I({
  name,
  size = 20,
  fill = false,
  className = "",
}: {
  name: keyof typeof icons;
  size?: number;
  fill?: boolean;
  className?: string;
}) {
  return (
    <HugeiconsIcon
      aria-hidden
      icon={icons[name]}
      size={size}
      className={className}
      strokeWidth={name === "check" ? 2.6 : 1.8}
      {...(fill ? { fill: "currentColor" } : {})}
    />
  );
}
export const XIcon = () => <I name="close" size={19} />;
export const CheckIcon = ({ className }: { className?: string }) => (
  <I name="check" className={className} size={15} />
);
export function SymbolIcon({ id }: { id: string }) {
  return (
    <span className={"symbol " + id}>
      <I name={id as keyof typeof icons} size={21} />
    </span>
  );
}
