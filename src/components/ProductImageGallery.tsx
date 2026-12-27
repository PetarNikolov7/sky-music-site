"use client";

import Image from "next/image";
import { useState } from "react";

type ProductImageGalleryProps = {
  productName: string;
  images: string[];
  fallbackImage?: string;
};

export default function ProductImageGallery({
  productName,
  images,
  fallbackImage,
}: ProductImageGalleryProps) {
  const galleryImages =
    images.length > 0 ? images : fallbackImage ? [fallbackImage] : [];

  const [selectedImage, setSelectedImage] = useState(galleryImages[0] ?? "");

  if (galleryImages.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="relative aspect-[1.15] max-h-[560px] overflow-hidden rounded-xl border border-slate-200 bg-[#f7f9fc]">
        <Image
          src={selectedImage}
          alt={productName}
          fill
          sizes="(max-width: 1024px) 100vw, 45vw"
          className="object-contain p-4 sm:p-8"
          priority
        />
      </div>

      {galleryImages.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
          {galleryImages.map((image, index) => {
            const active = selectedImage === image;

            return (
              <button
                key={image}
                type="button"
                onClick={() => setSelectedImage(image)}
                className={
                  active
                    ? "relative aspect-[1.25] overflow-hidden rounded-lg border-2 border-blue-600 bg-white"
                    : "relative aspect-[1.25] overflow-hidden rounded-lg border border-slate-200 bg-white opacity-90 transition hover:opacity-100"
                }
                aria-label={`Снимка ${index + 1} на ${productName}`}
                aria-pressed={active}
              >
                <Image
                  src={image}
                  alt={`${productName} снимка ${index + 1}`}
                  fill
                  sizes="120px"
                  className="object-contain p-2"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}