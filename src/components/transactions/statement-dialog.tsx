"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Download } from "lucide-react";
import { useState, type BaseSyntheticEvent } from "react";
import { useForm } from "react-hook-form";

import { SelectField } from "@/components/form/select-field";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { STATEMENT_PATH } from "@/features/transactions/paths";
import { statementSchema, type StatementValues } from "@/features/transactions/statement";

const FORMAT_OPTIONS = [
  { value: "pdf", label: "PDF (to read or print)" },
  { value: "csv", label: "CSV (for spreadsheets)" },
];

/**
 * FR-22/23: pick a period and format, then the browser downloads the statement. The file comes
 * from the server; the page stays where it is.
 */
export function StatementDialog({ defaultPeriod }: { defaultPeriod: { from: string; to: string } }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const form = useForm<StatementValues>({
    resolver: zodResolver(statementSchema),
    defaultValues: { ...defaultPeriod, format: "pdf" },
  });
  const { errors } = form.formState;
  // A plain GET form submission: the server answers with the file, so the page stays put.
  function onValid(_values: StatementValues, event?: BaseSyntheticEvent) {
    const formElement = event?.target;
    if (formElement instanceof HTMLFormElement) formElement.submit();
    setStarted(true);
    setOpen(false);
  }

  return (
    <div className="grid justify-items-end gap-1">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) setStarted(false);
          setOpen(next);
        }}
      >
        <DialogTrigger asChild>
          <Button size="lg">
            <Download aria-hidden="true" />
            Download statement
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-medium">Download a statement</DialogTitle>
            <DialogDescription>
              Your salary account and wallets together, with opening and closing balances. Dates are in Nigerian time.
            </DialogDescription>
          </DialogHeader>
          <form
            method="get"
            action={STATEMENT_PATH}
            noValidate
            onSubmit={form.handleSubmit(onValid)}
            className="grid gap-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="From" type="date" registration={form.register("from")} error={errors.from?.message} />
              <TextField label="To" type="date" registration={form.register("to")} error={errors.to?.message} />
            </div>
            <SelectField
              label="Format"
              placeholder="Choose a format"
              options={FORMAT_OPTIONS}
              registration={form.register("format")}
              error={errors.format?.message}
            />
            <DialogFooter>
              <Button type="submit" size="lg">
                Download
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <p role="status" className="text-sm text-muted-foreground">
        {started ? "Your statement is downloading." : ""}
      </p>
    </div>
  );
}
