/**
 * Shared card primitives (shadcn/ui pattern: plain markup we own, styled with our tokens).
 * Every card variant builds on these so borders, radius and spacing stay consistent.
 */

type ClassValue = string | false | null | undefined;

/** Joins class names, skipping empty values. */
export function cn(...classes: ClassValue[]) {
  return classes.filter(Boolean).join(" ");
}

type DivProps = React.HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: DivProps) {
  return <div className={cn("card relative overflow-hidden", className)} {...props} />;
}

export function CardBody({ className, ...props }: DivProps) {
  return <div className={cn("p-5 sm:p-6", className)} {...props} />;
}
