interface ImageGridProps {
  images: string[];
  label: string;
}

function ImageGrid({ images, label }: ImageGridProps) {
  if (images.length === 0) return null;

  return (
    <ul
      aria-label={label}
      className={`mt-3 grid gap-2 ${images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
    >
      {images.map((image, index) => (
        <li key={image}>
          <img
            src={image}
            alt={`${label} ${index + 1}`}
            loading="lazy"
            className="max-h-80 w-full rounded border border-line object-cover"
          />
        </li>
      ))}
    </ul>
  );
}

export default ImageGrid;
