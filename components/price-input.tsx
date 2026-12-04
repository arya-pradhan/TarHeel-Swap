"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// A text box rather than type="number", so the scroll wheel and arrow keys can't change the price.
// Accepts digits with up to two decimal places.
export function PriceInput({
  value,
  onValueChange,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
        $
      </span>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className="pl-6 tabular-nums"
        value={value}
        onChange={(event) => {
          const next = event.target.value.replace(/[$,\s]/g, "");
          if (/^\d{0,6}(\.\d{0,2})?$/.test(next)) onValueChange(next);
        }}
      />
    </div>
  );
}
