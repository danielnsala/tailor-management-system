
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import { uploadGalleryImage } from "../api/gallery";

import type {
  GalleryItem,
  GalleryItemType,
} from "../api/gallery";

type GalleryUploadFormProps = {
  token: string;
  onUploaded: (item: GalleryItem) => void;
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function GalleryUploadForm({
  token,
  onUploaded,
}: GalleryUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [itemType, setItemType] =
    useState<GalleryItemType>("PREVIOUS_WORK");

  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Create a temporary preview of the selected image.
  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function handleFileChange(
    selectedFile: File | null
  ) {
    setError("");
    setSuccess("");
    setFile(null);

    if (!selectedFile) return;

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError("Only JPEG, PNG, and WebP are supported.");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      return;
    }

    if (
      selectedFile.size === 0 ||
      selectedFile.size > MAX_IMAGE_SIZE
    ) {
      setError("Select a non-empty image of 5 MB or smaller.");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      return;
    }

    setFile(selectedFile);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select an image.");
      return;
    }

    if (!description.trim()) {
      setError("Please enter a description.");
      return;
    }

    setSaving(true);

    try {
      const newItem = await uploadGalleryImage(
        file,
        description.trim(),
        itemType,
        token
      );

      onUploaded(newItem);

      // Reset the form after a successful upload.
      setFile(null);
      setDescription("");
      setItemType("PREVIOUS_WORK");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccess("Image uploaded successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to upload image."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="gallery-upload-form"
      onSubmit={handleSubmit}
    >
      <h3>Add Gallery Image</h3>

      <label>
        Select Image
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={saving}
          onChange={(event) =>
            handleFileChange(
              event.target.files?.[0] ?? null
            )
          }
          required
        />
      </label>

      {file && previewUrl && (
        <img
          className="gallery-preview"
          src={previewUrl}
          alt="Selected image preview"
        />
      )}

      <label>
        Description
        <textarea
          value={description}
          onChange={(event) =>
            setDescription(event.target.value)
          }
          maxLength={1000}
          placeholder="Describe this image..."
          disabled={saving}
          required
        />
      </label>

      <label>
        Category
        <select
          value={itemType}
          disabled={saving}
          onChange={(event) =>
            setItemType(
              event.target.value as GalleryItemType
            )
          }
        >
          <option value="PREVIOUS_WORK">
            Previous Work
          </option>

          <option value="INSPIRATION">
            Inspiration
          </option>
        </select>
      </label>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <button
        type="submit"
        disabled={saving || !file}
      >
        {saving ? "Uploading..." : "Upload Image"}
      </button>
    </form>
  );
}

export default GalleryUploadForm;
