import Link from "next/link";

interface EmptyStateProps {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="platform-empty-state">
      <span className="platform-empty-icon" aria-hidden="true">⌕</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {actionLabel && (actionHref || onAction) ? (
        onAction ? (
          <button className="platform-button platform-button-secondary" type="button" onClick={onAction}>
            {actionLabel}
          </button>
        ) : (
          <Link className="platform-button platform-button-secondary" href={actionHref ?? "#"}>
            {actionLabel}
          </Link>
        )
      ) : null}
    </div>
  );
}
