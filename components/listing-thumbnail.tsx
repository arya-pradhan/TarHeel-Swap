import Image from "next/image";
import { ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function ListingThumbnail({ url, className }: { url: string | null; className?: string }) {
  return (
    <div className={cn("relative size-12 shrink-0 overflow-hidden rounded-md bg-muted", className)}>
      {url ? (
        <Image src={url} alt="" fill sizes="64px" className="object-cover" />
      ) : (
        <ImageIcon className="absolute inset-0 m-auto size-5 text-muted-foreground" aria-hidden />
      )}
    </div>
  );
}
