
import { useState } from "react";
import type { FormEvent } from "react";

import { updateGalleryItem } from "../api/gallery";

import type {
  GalleryItem,
  GalleryItemType,
} from "../api/gallery";

type GalleryEditFormProps = {
  item: GalleryItem;
  token: string;
  onUpdated: (item: GalleryItem) => void;
  onCancel: () => void;
};

function GalleryEditForm({
  item,
  token,
  onUpdated,
  onCancel,
}: GalleryEditFormProps) {
  const [description, setDescription] =
    useState(item.description);

  const [itemType, setItemType] =
    useState<GalleryItemType>(item.item_type);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (!description.trim()) {
      setError("Please enter a description.");
      return;
    }

    setSaving(true);

    try {
      const updatedItem = await updateGalleryItem(
        item.id,
        {
          description: description.trim(),
          item_type: itemType,
        },
        token
      );

      onUpdated(updatedItem);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update gallery item."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="gallery-edit-form"
      onSubmit={handleSubmit}
    >
      <label>
        Description
        <textarea
          value={description}
          onChange={(event) =>
            setDescription(event.target.value)
          }
          maxLength={1000}
          disabled={saving}
          required
        />
      </label>

      <label>
        Category
        <select
          value={itemType}
          onChange={(event) =>
            setItemType(
              event.target.value as GalleryItemType
            )
          }
          disabled={saving}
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

      <div className="gallery-actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default GalleryEditForm;
