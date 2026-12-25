import { cn } from "@/lib/utils";

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("mb-1.5 block text-sm font-medium text-fg", className)} {...props}>
      {children}
      {required && <span className="ml-0.5 text-danger">*</span>}
    </label>
  );
}

export interface FieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  /** Helper text under the control. */
  hint?: React.ReactNode;
  /** Error text; replaces the hint. */
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/** Label + control + hint/error. Wrap every form control in this. */
export function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      {label && (
        <Label htmlFor={htmlFor} required={required}>
          {label}
        </Label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/** Responsive grid for form fields: 1 column on mobile, up to `cols` on desktop. */
export function FormGrid({
  cols = 3,
  className,
  children,
}: {
  cols?: 1 | 2 | 3 | 4;
  className?: string;
  children: React.ReactNode;
}) {
  const colClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  }[cols];
  return <div className={cn("grid gap-4", colClass, className)}>{children}</div>;
}

export interface FloatingFieldProps {
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Outlined field with its label on the top border (styles: .float-field in globals.css). */
export function FloatingField({ label, required, hint, error, className, children }: FloatingFieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="float-field" data-invalid={error ? true : undefined}>
        {children}
        <span className="float-label" aria-hidden>
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </span>
      </div>
      {error ? <p className="mt-1.5 text-xs text-danger">{error}</p> : hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
