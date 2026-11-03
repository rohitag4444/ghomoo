interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  title = "Something interrupted the journey",
  description = "We couldn't load this part of Ghoomo. Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="platform-error-state" role="alert">
      <span className="platform-empty-icon" aria-hidden="true">!</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {onRetry ? (
        <button className="platform-button platform-button-secondary" type="button" onClick={onRetry}>
          Try again <span aria-hidden="true">↗</span>
        </button>
      ) : null}
    </div>
  );
}
