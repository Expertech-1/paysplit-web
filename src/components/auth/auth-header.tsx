/** Title and supporting line at the top of every auth card. */
export function AuthHeader({ title, description }: { title: string; description: string }) {
  return (
    <header className="grid gap-1 text-center">
      <h1 className="text-2xl leading-7 font-medium">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </header>
  );
}
