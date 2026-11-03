"use client";

import Image from "next/image";
import { useState } from "react";

interface DestinationGalleryProps {
  name: string;
  images: string[];
}

export default function DestinationGallery({ name, images }: DestinationGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeImage = images[activeIndex] ?? images[0];

  if (!activeImage) return null;

  return (
    <div className="destination-gallery">
      <div className="destination-gallery-main">
        <Image
          src={activeImage}
          alt={`${name} view ${activeIndex + 1}`}
          fill
          priority
          sizes="(max-width: 900px) 100vw, 58vw"
        />
        <span className="destination-gallery-counter">{activeIndex + 1} / {images.length}</span>
      </div>
      <div className="destination-gallery-thumbs" aria-label={`${name} photo gallery`}>
        {images.map((image, index) => (
          <button
            key={image}
            type="button"
            className={`destination-gallery-thumb ${index === activeIndex ? "destination-gallery-thumb-active" : ""}`}
            aria-label={`Show ${name} photo ${index + 1}`}
            aria-pressed={index === activeIndex}
            onClick={() => setActiveIndex(index)}
          >
            <Image src={image} alt="" fill sizes="96px" />
          </button>
        ))}
      </div>
    </div>
  );
}
