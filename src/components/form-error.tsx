import { cn } from "@/lib/utils";

export function FormError({ message, className }: { message: string; className?: string }) {
  return message ? <p role="alert" className={cn("text-sm text-red-800 dark:text-red-300", className)}>{message}</p> : null;
}
