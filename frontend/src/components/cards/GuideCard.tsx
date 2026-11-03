import Image from "next/image";
import Link from "next/link";
import type { Guide } from "@/src/types/models";
import StarRating from "@/src/components/common/StarRating";
import { formatPrice } from "@/src/utils/format";

export default function GuideCard({ guide }: { guide: Guide }) {
  return (
    <article className="guide-card-platform">
      <Link href={`/guides/${guide.slug}`} className="guide-card-image-link" aria-label={`View ${guide.name}'s profile`}>
        <div className="guide-card-image-wrap"><Image src={guide.image} alt={guide.name} fill sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 25vw" /><span className="guide-card-location">{guide.city}, {guide.state}</span></div>
      </Link>
      <div className="guide-card-body">
        <div className="guide-card-name-row"><div><h2>{guide.name}</h2><p>{guide.shortIntro}</p></div><StarRating rating={guide.rating} /></div>
        <div className="guide-card-tags">{guide.languages.slice(0, 2).map((language) => <span key={language}>{language}</span>)}{guide.expertise.slice(0, 2).map((skill) => <span key={skill}>{skill}</span>)}</div>
        <div className="guide-card-meta"><span>{guide.experienceYears} years experience</span><span>From <strong>{formatPrice(guide.startingPrice)}</strong>/day</span></div>
        <Link className="platform-text-button" href={`/guides/${guide.slug}`}>View profile <span aria-hidden="true">↗</span></Link>
      </div>
    </article>
  );
}
