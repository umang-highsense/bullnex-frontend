import { ArrowLeft } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "./logo";

/** Full-page message used by the 404 and Unauthorized screens. */
export function StatusScreen({
  code,
  title,
  description,
}: {
  code: string;
  title: string;
  description: string;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_70%)]"
      />
      <div className="relative animate-rise-in">
        <Logo className="mx-auto mb-10 justify-center" />
        <p className="bg-gradient-to-br from-primary to-info bg-clip-text text-7xl font-bold tracking-tight text-transparent sm:text-8xl">
          {code}
        </p>
        <h1 className="mt-4 text-xl font-semibold text-fg sm:text-2xl">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
        <ButtonLink href="/" className="mt-8">
          <ArrowLeft />
          Back to Dashboard
        </ButtonLink>
      </div>
    </div>
  );
}
