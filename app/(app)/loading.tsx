import { ListSkeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <ListSkeleton rows={5} />
    </div>
  );
}