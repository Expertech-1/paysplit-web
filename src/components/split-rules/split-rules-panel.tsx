"use client";

import { Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { StatusBadge } from "@/components/states/status-badge";
import { Button } from "@/components/ui/button";
import { deleteSplitRuleAction, setSplitRuleActiveAction } from "@/features/split-rules/actions";
import {
  allocationLabel,
  BLOCKED_REASON,
  DESTINATION_TYPE_LABELS,
  RULE_STATUS,
} from "@/features/split-rules/labels";
import type { SplitRuleValues } from "@/features/split-rules/schemas";
import type { SplitRule, SplitRuleStatus } from "@/lib/api/split-rules";
import { koboToNairaInput, basisPointsToPercent } from "@/lib/format/money-input";
import { DESTINATIONS_PATH } from "@/features/beneficiaries/paths";

import { SplitRuleFormDialog, type DestinationOption } from "./split-rule-form-dialog";

type Filter = "all" | SplitRuleStatus;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "draft", label: "Draft" },
];

type SplitRulesPanelProps = {
  rules: SplitRule[];
  /** Every wallet and beneficiary of the user. */
  destinations: readonly DestinationOption[];
};

/** FR-15 to FR-17: the rules in execution order, with create, review and activate, pause, edit, remove. */
export function SplitRulesPanel({ rules, destinations }: SplitRulesPanelProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [announcement, setAnnouncement] = useState("");
  const announce = (message: string) => () => setAnnouncement(message);
  const taken = new Set(rules.map((rule) => `${rule.destination.type}:${rule.destination.id}`));
  const free = destinations.filter((destination) => !taken.has(destination.value));
  const shown = filter === "all" ? rules : rules.filter((rule) => rule.status === filter);

  const createButton = (
    <Button type="button" size="lg" disabled={free.length === 0}>
      <Plus aria-hidden="true" />
      Create rule
    </Button>
  );

  return (
    <section aria-labelledby="rules-heading" className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="rules-heading" className="text-lg font-semibold">
          Your rules
        </h2>
        {free.length > 0 ? (
          <SplitRuleFormDialog destinations={free} trigger={createButton} onSaved={announce("Draft rule saved.")} />
        ) : (
          createButton
        )}
      </div>
      {free.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {destinations.length === 0 ? "A rule sends money to a wallet or beneficiary. " : "Every destination already has a rule. "}
          <Link href={DESTINATIONS_PATH} className="text-primary underline">
            Add a wallet or beneficiary
          </Link>{" "}
          to create {destinations.length === 0 ? "your first" : "another"} rule.
        </p>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div role="group" aria-label="Show rules" className="flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={filter === option.value ? "default" : "outline"}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">{rules.length === 0 ? "No split rules yet" : "No rules here"}</p>
          <p className="max-w-md text-muted-foreground">
            {rules.length === 0
              ? "Create a rule for each wallet or beneficiary. Rules run in priority order every time your salary arrives."
              : "Choose another filter to see your other rules."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Split rules in the order they run</caption>
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Priority
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Rule
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Destination
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Allocation
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((rule) => (
                <RuleRow key={rule.id} rule={rule} announce={announce} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function RuleRow({ rule, announce }: { rule: SplitRule; announce: (message: string) => () => void }) {
  const status = RULE_STATUS[rule.status];
  const blocked = rule.status === "active" && rule.blockedReason ? BLOCKED_REASON[rule.blockedReason] : null;
  const destinationLabel = `${rule.destination.name} (${DESTINATION_TYPE_LABELS[rule.destination.type]})`;

  return (
    <tr>
      <td className="px-4 py-3 tabular-nums">{rule.priority}</td>
      <th scope="row" className="px-4 py-3 font-medium">
        {rule.name}
      </th>
      <td className="px-4 py-3">
        {rule.destination.name}
        <span className="block text-muted-foreground">{DESTINATION_TYPE_LABELS[rule.destination.type]}</span>
      </td>
      <td className="px-4 py-3 tabular-nums">{allocationLabel(rule.allocation)}</td>
      <td className="px-4 py-3">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {blocked && (
          <span className="mt-1 block text-muted-foreground">
            {blocked.text}{" "}
            <Link href={blocked.href} className="text-primary underline">
              {blocked.action}
            </Link>
          </span>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          {rule.status === "active" ? (
            <ConfirmDialog
              title={`Pause ${rule.name}?`}
              description="Future splits skip this rule until you resume it. Nothing already sent changes."
              confirmLabel="Pause rule"
              pendingLabel="Pausing…"
              cancelLabel="Keep active"
              onConfirm={() => setSplitRuleActiveAction(rule.id, false)}
              onDone={announce("Rule paused.")}
              trigger={
                <Button type="button" variant="ghost" size="icon-lg" aria-label={`Pause ${rule.name}`}>
                  <Pause aria-hidden="true" />
                </Button>
              }
            />
          ) : (
            <ConfirmDialog
              title={rule.status === "draft" ? "Review and activate" : `Resume ${rule.name}?`}
              description="From the next split, this rule moves money as shown:"
              confirmLabel={rule.status === "draft" ? "Activate rule" : "Resume rule"}
              pendingLabel="Saving…"
              cancelLabel="Not now"
              onConfirm={() => setSplitRuleActiveAction(rule.id, true)}
              onDone={announce("Rule active.")}
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  aria-label={`${rule.status === "draft" ? "Review and activate" : "Resume"} ${rule.name}`}
                >
                  <Play aria-hidden="true" />
                </Button>
              }
            >
              <RuleReview rule={rule} />
            </ConfirmDialog>
          )}
          <SplitRuleFormDialog
            destinations={[]}
            existing={{ id: rule.id, values: toFormValues(rule), destinationLabel }}
            trigger={
              <Button type="button" variant="ghost" size="icon-lg" aria-label={`Edit ${rule.name}`}>
                <Pencil aria-hidden="true" />
              </Button>
            }
            onSaved={announce("Rule updated.")}
          />
          <ConfirmDialog
            title={`Remove ${rule.name}?`}
            description="Future splits stop sending money to this destination. Past splits stay in your history."
            confirmLabel="Remove"
            pendingLabel="Removing…"
            cancelLabel="Keep rule"
            destructive
            onConfirm={() => deleteSplitRuleAction(rule.id)}
            onDone={announce("Rule removed.")}
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="text-destructive hover:text-destructive"
                aria-label={`Remove ${rule.name}`}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            }
          />
        </div>
      </td>
    </tr>
  );
}

/** FR-16: everything the user is agreeing to, before activation. */
function RuleReview({ rule }: { rule: SplitRule }) {
  const rows: [string, string][] = [
    ["Rule name", rule.name],
    ["Destination", `${rule.destination.name} (${DESTINATION_TYPE_LABELS[rule.destination.type]})`],
    ["Category", rule.destination.category.charAt(0).toUpperCase() + rule.destination.category.slice(1)],
    ["Method", rule.allocation.method === "fixed" ? "Fixed amount" : "Percentage"],
    ["Value", allocationLabel(rule.allocation)],
    ["Priority", String(rule.priority)],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border p-4 text-sm">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function toFormValues(rule: SplitRule): SplitRuleValues {
  return {
    name: rule.name,
    destination: `${rule.destination.type}:${rule.destination.id}`,
    method: rule.allocation.method,
    value:
      rule.allocation.method === "fixed"
        ? koboToNairaInput(rule.allocation.amount.amountMinor)
        : basisPointsToPercent(rule.allocation.basisPoints),
    priority: String(rule.priority) as SplitRuleValues["priority"],
  };
}
