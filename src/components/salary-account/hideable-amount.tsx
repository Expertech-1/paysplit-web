"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** A balance the user can hide from people looking over their shoulder. */
export function HideableAmount({ text, label }: { text: string; label: string }) {
  const [isHidden, setIsHidden] = useState(false);

  return (
    <div className="flex items-center gap-3">
      <p className="text-4xl font-semibold tabular-nums md:text-5xl">
        {isHidden ? <span aria-label={`${label} hidden`}>••••••</span> : text}
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label={`${isHidden ? "Show" : "Hide"} ${label}`}
        aria-pressed={isHidden}
        onClick={() => setIsHidden((hidden) => !hidden)}
      >
        {isHidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
      </Button>
    </div>
  );
}
