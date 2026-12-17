import { Skeleton } from "@/components/ui/skeleton";

export function PageLoading({ message }: { message: string }) {
  return <div role="status" className="grid min-h-[65vh] place-items-center p-6">
    <div className="grid w-full max-w-md gap-4">
      <p className="text-center text-sm font-medium text-muted-foreground">{message}</p>
      <Skeleton aria-hidden="true" className="h-32 motion-reduce:animate-none" />
      <Skeleton aria-hidden="true" className="h-10 motion-reduce:animate-none" />
    </div>
  </div>;
}
