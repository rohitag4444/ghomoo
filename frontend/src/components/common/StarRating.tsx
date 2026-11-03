interface StarRatingProps {
  rating: number;
  reviewCount?: number;
}

export default function StarRating({ rating, reviewCount }: StarRatingProps) {
  return (
    <span className="star-rating" aria-label={`${rating} out of 5 stars`}>
      <span aria-hidden="true">★</span> {rating.toFixed(1)}
      {reviewCount !== undefined ? (
        <span className="star-rating-count">({reviewCount})</span>
      ) : null}
    </span>
  );
}
