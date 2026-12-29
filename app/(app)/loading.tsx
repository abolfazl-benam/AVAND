import { ListSkeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="mm-page">
      <ListSkeleton rows={5} />
    </div>
  );
}