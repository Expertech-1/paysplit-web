import { LogoMark } from "@/components/layout/logo-mark";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center bg-muted px-4 py-12">
      <div className="grid w-full max-w-135 gap-5 rounded-2xl bg-card p-6 shadow-xl">
        <LogoMark className="size-12 justify-self-center text-foreground" />
        {children}
      </div>
    </main>
  );
}
