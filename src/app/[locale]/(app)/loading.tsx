import { Bag } from "@/components/bag";

export default function Loading() {
  return (
    <div className="grid min-h-[75vh] place-items-center" aria-busy="true">
      <span className="animate-late">
        <Bag state="way" width={56} />
      </span>
    </div>
  );
}
