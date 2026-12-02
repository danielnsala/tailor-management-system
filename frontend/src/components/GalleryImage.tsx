
import { useEffect, useState } from "react";
import { getGalleryImage } from "../api/gallery";

type GalleryImageProps = {
  filename: string;
  description: string;
  token: string;
};

function GalleryImage({
  filename,
  description,
  token,
}: GalleryImageProps) {
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    async function loadImage() {
      setLoading(true);
      setError("");
      setImageUrl("");

      try {
        const blob = await getGalleryImage(
          filename,
          token
        );

        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);

        setImageUrl(objectUrl);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load image."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [filename, token]);

  if (loading) {
    return <p>Loading image...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!imageUrl) {
    return null;
  }

  return (
    <img
      className="gallery-image"
      src={imageUrl}
      alt={description || "Gallery image"}
    />
  );
}

export default GalleryImage;
