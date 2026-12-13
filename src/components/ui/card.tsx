import { cn } from "@/lib/utils";
import { LoadingOverlay, TopProgress } from "./loading";

export function Card({
  className,
  interactive,
  loading,
  loadingLabel,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
  /** Section-level loading: dims this card only, with a spinner and top bar. */
  loading?: boolean;
  loadingLabel?: string;
}) {
  return (
    <div
      aria-busy={loading || undefined}
      className={cn(
        "relative rounded-xl border border-line bg-surface shadow-card transition-[border-color,box-shadow,transform] duration-200",
        interactive && "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-pop active:translate-y-0",
        className,
      )}
      {...props}
    >
      {children}
      {loading !== undefined && (
        <>
          <TopProgress show={loading} />
          <LoadingOverlay show={loading} label={loadingLabel} />
        </>
      )}
    </div>
  );
}

export interface CardHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons or controls on the right. */
  actions?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

export function CardHeader({ title, description, actions, icon, className }: CardHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary [&_svg]:size-[18px]">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-fg">{title}</h3>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4",
        className,
      )}
      {...props}
    />
  );
}
