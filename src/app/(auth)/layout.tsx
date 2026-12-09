import { Wordmark } from "@/components/layout/wordmark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center gap-8 bg-muted px-4 py-12">
      <Wordmark href="/login" />
      <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm sm:p-8">{children}</div>
    </main>
  );
}
