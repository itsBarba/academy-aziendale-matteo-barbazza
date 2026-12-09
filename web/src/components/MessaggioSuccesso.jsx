import { CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

function MessaggioSuccesso({ children, className }) {
  return (
    <Alert role="status" className={cn("border-primary/30 bg-primary/5 text-primary", className)}>
      <CircleCheck />
      <AlertDescription className="text-primary">{children}</AlertDescription>
    </Alert>
  );
}

export default MessaggioSuccesso;
