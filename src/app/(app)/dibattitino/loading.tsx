import { Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-10">
      <Skeleton className="h-8 w-52" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-border bg-card px-4 py-6">
          <Skeleton className="aspect-square w-full max-w-[min(86vw,26rem)] rounded-full" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <Skeleton className="h-28 w-full rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
