import { X } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";

export interface ToastState {
  type: "success" | "error";
  message: string;
}

function Toast({ toast, onClose }: { toast: ToastState | null; onClose: () => void }) {
  if (!toast) return null;

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-50 flex max-w-md items-start gap-3 rounded-lg border bg-card p-4 text-sm shadow-lg",
        toast.type === "success" ? "border-emerald-200" : "border-red-200",
      )}
    >
      <p className={cn("flex-1", toast.type === "success" ? "text-emerald-700" : "text-red-700")}>{toast.message}</p>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
        <X size={14} />
      </Button>
    </div>
  );
}

export default Toast;
