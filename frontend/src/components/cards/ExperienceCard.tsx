import Image from "next/image";
import Link from "next/link";
import type { Experience } from "@/src/types/models";
import { getGuideById } from "@/src/data/guides";
import SaveExperienceButton from "@/src/components/common/SaveExperienceButton";
import StarRating from "@/src/components/common/StarRating";
import { formatCategory, formatPrice } from "@/src/utils/format";

interface ExperienceCardProps {
  experience: Experience;
  compact?: boolean;
}

export default function ExperienceCard({ experience, compact = false }: ExperienceCardProps) {
  const guide = getGuideById(experience.guideId);

  return (
    <article className={`experience-card-platform ${compact ? "experience-card-compact" : ""}`}>
      <div className="experience-card-image-wrap">
        <Link href={`/experiences/${experience.slug}`} className="experience-card-image-link" aria-label={`View ${experience.title}`}>
          <Image
            src={experience.image}
            alt={experience.title}
            fill
            sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw"
          />
          <span className="experience-card-category">{formatCategory(experience.category)}</span>
        </Link>
        <SaveExperienceButton experienceId={experience.id} experienceName={experience.title} />
      </div>
      <Link href={`/experiences/${experience.slug}`} className="experience-card-body">
        <div className="experience-card-heading">
          <div>
            <h2>{experience.title}</h2>
            <p>{experience.location}</p>
          </div>
          <StarRating rating={experience.rating} />
        </div>
        <p className="experience-card-description">{experience.shortDescription}</p>
        <div className="experience-card-facts">
          <span>{experience.durationLabel}</span>
          <span>{formatCategory(experience.difficulty)}</span>
          {guide ? <span>with {guide.name.split(" ")[0]}</span> : null}
        </div>
        <div className="experience-card-footer">
          <span>From <strong>{formatPrice(experience.price)}</strong> <small>/ person</small></span>
          <span className="experience-card-link">View details <span aria-hidden="true">↗</span></span>
        </div>
      </Link>
    </article>
  );
}
