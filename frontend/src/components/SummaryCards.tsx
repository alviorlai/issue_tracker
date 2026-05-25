import { AlertTriangle, CheckCircle2, Circle, Clock3, ListChecks, PauseCircle } from "lucide-react";
import { Dashboard } from "../api";
import { Card } from "./ui/card";

interface Props {
  summary: Dashboard["summary"];
  onCardClick?: (key: keyof Dashboard["summary"]) => void;
}

const cards = [
  { key: "total", label: "Total issues", icon: ListChecks },
  { key: "open", label: "Open", icon: Circle },
  { key: "in_progress", label: "In Progress", icon: Clock3 },
  { key: "blocked", label: "Blocked", icon: PauseCircle },
  { key: "closed", label: "Closed", icon: CheckCircle2 },
  { key: "overdue", label: "Overdue", icon: AlertTriangle },
] as const;

function SummaryCards({ summary, onCardClick }: Props) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      {cards.map(({ key, label, icon: Icon }) => (
        <button key={key} className="text-left" onClick={() => onCardClick?.(key)}>
          <Card className="p-4 transition-colors hover:bg-muted/50">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-muted text-muted-foreground">
                <Icon size={17} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="mt-1 text-2xl font-semibold">{summary[key]}</p>
              </div>
            </div>
          </Card>
        </button>
      ))}
    </section>
  );
}

export default SummaryCards;
