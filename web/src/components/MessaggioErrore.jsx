import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

function MessaggioErrore({ children, className }) {
  return (
    <Alert variant="destructive" className={cn("border-destructive/30 bg-destructive/5", className)}>
      <CircleAlert />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

export default MessaggioErrore;
