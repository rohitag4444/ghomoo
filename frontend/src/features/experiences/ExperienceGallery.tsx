"use client";

import Image from "next/image";
import { useState } from "react";

interface ExperienceGalleryProps {
  title: string;
  images: string[];
}

export default function ExperienceGallery({ title, images }: ExperienceGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex] ?? images[0];
  if (!activeImage) return null;

  return (
    <div className="experience-gallery">
      <div className="experience-gallery-main">
        <Image src={activeImage} alt={`${title} photo ${activeIndex + 1}`} fill priority sizes="(max-width: 900px) 100vw, 62vw" />
        <span className="destination-gallery-counter">{activeIndex + 1} / {images.length}</span>
      </div>
      <div className="destination-gallery-thumbs" aria-label={`${title} photo gallery`}>
        {images.map((image, index) => (
          <button className={`destination-gallery-thumb ${index === activeIndex ? "destination-gallery-thumb-active" : ""}`} key={image} type="button" aria-label={`Show photo ${index + 1}`} aria-pressed={index === activeIndex} onClick={() => setActiveIndex(index)}>
            <Image src={image} alt="" fill sizes="96px" />
          </button>
        ))}
      </div>
    </div>
  );
}
