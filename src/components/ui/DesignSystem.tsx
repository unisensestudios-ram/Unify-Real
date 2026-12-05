import React from "react";

interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
  highlight?: boolean;
  children: React.ReactNode;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  elevated = false,
  interactive = false,
  highlight = false,
  className = "",
  children,
  ...props
}) => {
  const baseBg = elevated
    ? "bg-[var(--bg-subtle)]"
    : "bg-[var(--bg-card)]";
  const borderStyle = highlight
    ? "border-[var(--accent)]/60 shadow-sm"
    : "border-[var(--border-subtle)] shadow-xs";
  const interactiveStyle = interactive
    ? "transition-all duration-150 hover:border-[var(--accent-hover)]/60 hover:bg-[var(--bg-subtle)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    : "";

  return (
    <div
      className={`rounded-2xl border ${baseBg} ${borderStyle} ${interactiveStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  action,
  className = "",
}) => (
  <div className={`flex flex-wrap items-end justify-between gap-2 ${className}`}>
    <div className="min-w-0">
      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)]">
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

interface ActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}) => {
  const variants: Record<NonNullable<ActionButtonProps["variant"]>, string> = {
    primary:
      "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] border border-transparent shadow-xs",
    secondary:
      "bg-[var(--bg-subtle)] hover:bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50",
    ghost:
      "bg-transparent hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent",
    danger:
      "bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white border border-transparent shadow-xs",
  };

  const sizes: Record<NonNullable<ActionButtonProps["size"]>, string> = {
    sm: "min-h-[40px] px-3 py-2 text-xs rounded-xl",
    md: "min-h-[44px] px-4 py-2.5 text-sm rounded-xl",
    lg: "min-h-[52px] px-5 py-3 text-base rounded-2xl",
  };

  return (
    <button
      type={type}
      className={`touch-target inline-flex items-center justify-center gap-2 font-semibold transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed whitespace-normal text-center leading-snug ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

interface StatusBadgeProps {
  tone?: "accent" | "success" | "warning" | "danger" | "neutral";
  children: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = "accent",
  children,
  className = "",
}) => {
  const tones: Record<NonNullable<StatusBadgeProps["tone"]>, string> = {
    accent:
      "bg-[var(--accent-muted)] border-[var(--accent)]/35 text-[var(--accent-text)]",
    success:
      "bg-[var(--success-surface)] border-[var(--success-border)] text-[var(--success-text)]",
    warning:
      "bg-[var(--warning-surface)] border-[var(--warning-border)] text-[var(--warning-text)]",
    danger:
      "bg-[var(--danger-surface)] border-[var(--danger-border)] text-[var(--danger-text)]",
    neutral:
      "bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold leading-tight ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

interface IconBadgeProps {
  tone?: "accent" | "neutral" | "danger";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
  className?: string;
}

export const IconBadge: React.FC<IconBadgeProps> = ({
  tone = "accent",
  size = "md",
  children,
  className = "",
}) => {
  const tones = {
    accent:
      "bg-[var(--accent-muted)] border border-[var(--accent)]/30 text-[var(--accent-text)]",
    neutral:
      "bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]",
    danger:
      "bg-[var(--danger-surface)] border border-[var(--danger-border)] text-[var(--danger-text)]",
  };
  const sizes = {
    sm: "w-9 h-9 rounded-lg",
    md: "w-11 h-11 rounded-xl",
    lg: "w-13 h-13 rounded-2xl",
  };
  return (
    <div
      className={`shrink-0 flex items-center justify-center ${tones[tone]} ${sizes[size]} ${className}`}
    >
      {children}
    </div>
  );
};

export const ResponsiveContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div className={`w-full max-w-6xl mx-auto min-w-0 ${className}`}>
    {children}
  </div>
);
