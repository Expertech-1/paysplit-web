"use client";

import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { maskAccountNumber } from "@/lib/format/account-number";

type AccountNumberRevealProps = {
  accountNumber: string;
  /** Names the account for screen readers, e.g. "salary account". */
  label: string;
};

/** A masked account number the owner can reveal and copy (FR-07: share it with an employer). */
export function AccountNumberReveal({ accountNumber, label }: AccountNumberRevealProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Clipboard access can be refused; revealing the number lets the user copy it by hand.
      setIsVisible(true);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-mono text-2xl font-medium tracking-wider tabular-nums">
        {isVisible ? accountNumber : maskAccountNumber(accountNumber)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        aria-label={`${isVisible ? "Hide" : "Show"} ${label} number`}
        aria-pressed={isVisible}
        onClick={() => setIsVisible((visible) => !visible)}
      >
        {isVisible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
      <Button type="button" variant="outline" size="lg" onClick={copy}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Copied" : "Copy number"}
      </Button>
      <span role="status" className="sr-only">
        {copied ? `${label} number copied` : ""}
      </span>
    </div>
  );
}
