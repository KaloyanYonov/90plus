import { useState } from "react";
import Modal from "./Modal";

interface ImageGridProps {
  images: string[];
  label: string;
}

function ImageGrid({ images, label }: ImageGridProps) {
  const [selectedImage, setSelectedImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  if (images.length === 0) return null;

  const isSingle = images.length === 1;

  return (
    <>
      <ul
        aria-label={label}
        className={`mt-3 grid gap-2 ${isSingle ? "grid-cols-1" : "grid-cols-2"}`}
      >
        {images.map((image, index) => (
          <li key={image}>
            <button
              type="button"
              aria-label={`View image ${index + 1} of ${images.length}`}
              aria-haspopup="dialog"
              onClick={() =>
                setSelectedImage({
                  src: image,
                  alt: `${label} ${index + 1}`,
                })
              }
              className={`relative z-10 block cursor-zoom-in rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${isSingle ? "w-fit max-w-full" : "w-full"}`}
            >
              <img
                src={image}
                alt={`${label} ${index + 1}`}
                loading="lazy"
                className={`rounded-xl border border-line ${isSingle ? "max-h-80 w-auto max-w-full object-contain" : "max-h-96 w-full object-cover"}`}
              />
            </button>
          </li>
        ))}
      </ul>

      {selectedImage && (
        <Modal
          title={selectedImage.alt}
          variant="image"
          isOpen
          onClose={() => setSelectedImage(null)}
          actions={
            <button
              type="button"
              aria-label="Close image preview"
              onClick={() => setSelectedImage(null)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                aria-hidden="true"
                className="size-4"
              >
                <path d="m6 6 12 12M6 18 18 6" />
              </svg>
            </button>
          }
        >
          <img
            src={selectedImage.src}
            alt={selectedImage.alt}
            className="block max-h-[calc(100dvh-2rem)] w-auto max-w-full object-contain"
          />
        </Modal>
      )}
    </>
  );
}

export default ImageGrid;
