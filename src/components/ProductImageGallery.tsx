"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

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
  const galleryImages = [...new Set((images.length ? images : [fallbackImage ?? ""]).filter(Boolean))];
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const count = galleryImages.length;
  const index = Math.min(selected, Math.max(0, count - 1));
  const image = galleryImages[index];

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [expanded]);

  function step(delta: number) {
    setSelected(current => (Math.min(current, count - 1) + delta + count) % count);
  }

  function openGallery() {
    dialogRef.current?.showModal();
    setExpanded(true);
  }

  function closeGallery() {
    dialogRef.current?.close();
  }

  if (!image) return null;

  return (
    <div className="product-gallery-widget">
      <button ref={openRef} type="button" className="product-gallery-main" onClick={openGallery} aria-label={`Увеличи снимка ${index + 1} на ${productName}`}>
        <Image src={image} alt={productName} fill sizes="(max-width: 760px) 94vw, (max-width: 1500px) 48vw, 700px" className="product-gallery-photo" preload={index === 0}/>
        <span className="product-gallery-zoom" aria-hidden="true">Увеличи снимката <span>＋</span></span>
      </button>
      {count > 1 && <div className="product-gallery-navigation">
        <button type="button" className="product-gallery-arrow" onClick={() => step(-1)} aria-label="Предишна снимка">‹</button>
        <span aria-live="polite">{index + 1} / {count}</span>
        <button type="button" className="product-gallery-arrow" onClick={() => step(1)} aria-label="Следваща снимка">›</button>
      </div>}
      {count > 1 && <div className="product-gallery-thumbs" aria-label="Избери снимка">
        {galleryImages.map((src, i) => <button key={src} type="button" className={index === i ? "product-gallery-thumb is-active" : "product-gallery-thumb"} aria-label={`Снимка ${i + 1} на ${productName}`} aria-pressed={index === i} onClick={() => setSelected(i)}>
          <Image src={src} alt="" fill sizes="110px" className="product-gallery-thumb-photo"/>
        </button>)}
      </div>}
      <dialog ref={dialogRef} className="product-lightbox" aria-label={`Галерия: ${productName}`} onClose={() => {setExpanded(false); openRef.current?.focus();}} onClick={event => {if (event.target === event.currentTarget) closeGallery();}} onKeyDown={event => {
        if (count > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
        <div className="product-lightbox-panel">
          <div className="product-lightbox-header"><span>{productName}</span><button type="button" onClick={closeGallery} aria-label="Затвори галерията">×</button></div>
          <div className="product-lightbox-image">
            {expanded&&<Image src={image} alt={productName} fill sizes="(max-width: 760px) 96vw, 86vw" className="product-gallery-photo" loading="eager"/>}
          </div>
          {count > 1 && <div className="product-gallery-navigation">
            <button type="button" className="product-gallery-arrow" onClick={() => step(-1)} aria-label="Предишна снимка в галерията">‹</button>
            <span aria-live="polite">{index + 1} / {count}</span>
            <button type="button" className="product-gallery-arrow" onClick={() => step(1)} aria-label="Следваща снимка в галерията">›</button>
          </div>}
        </div>
      </dialog>
    </div>
  );
}
