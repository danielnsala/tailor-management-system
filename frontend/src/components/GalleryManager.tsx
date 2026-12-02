
import { useEffect, useState } from "react";

import {
  getGalleryItems,
  deleteGalleryItem,
} from "../api/gallery";

import type {
  GalleryItem,
  GalleryItemType,
} from "../api/gallery";

import GalleryImage from "./GalleryImage";
import GalleryUploadForm from "./GalleryUploadForm";
import GalleryEditForm from "./GalleryEditForm";

type GalleryManagerProps = {
  token: string;
};

type GalleryFilter = "ALL" | GalleryItemType;

function GalleryManager({
  token,
}: GalleryManagerProps) {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingItemId, setEditingItemId] =
  useState<number | null>(null);
  const [deletingItemId, setDeletingItemId] =
  useState<number | null>(null);

  const [deleteError, setDeleteError] = useState("");
  const [filter, setFilter] =
  useState<GalleryFilter>("ALL");

  useEffect(() => {
    let cancelled = false;

    async function loadGallery() {
      setLoading(true);
      setError("");

      try {
        const data = await getGalleryItems(token);

        if (!cancelled) {
          setItems(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load gallery."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadGallery();

    return () => {
      cancelled = true;
    };
  }, [token]);


 async function handleDeleteItem(item: GalleryItem) {
   if (deletingItemId !== null || editingItemId !== null) {
     return;
   }
 
   const confirmed = window.confirm(
     "Are you sure you want to delete this gallery image? This action cannot be undone."
   );
 
   if (!confirmed) return;
 
   setDeletingItemId(item.id);
   setDeleteError("");

   try {
     await deleteGalleryItem(item.id, token);
 
     setItems((previous) =>
       previous.filter(
         (current) => current.id !== item.id
       )
     );
   } catch (err) {
     setDeleteError(
       err instanceof Error
         ? err.message
         : "Failed to delete gallery item."
     );
   } finally {
     setDeletingItemId(null);
   }
 }

  const filteredItems =
    filter === "ALL"
        ? items
        : items.filter(
            (item) => item.item_type === filter
        );
  
  if (loading) {
    return <p>Loading gallery...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  return (
    <section className="gallery-manager">
      <h2>Gallery Manager</h2>


        <GalleryUploadForm
        token={token}
        onUploaded={(newItem) => {
            setItems((previous) => [
            newItem,
            ...previous,
            ]);
        }}
        />

        {deleteError && (
          <p role="alert">{deleteError}</p>
         )}


        <div className="gallery-filter">
        <label>
            Filter by Category

            <select
            value={filter}
            disabled={editingItemId !== null}
            onChange={(event) =>
                setFilter(
                event.target.value as GalleryFilter
                )
            }
            >
            <option value="ALL">
                All Images
            </option>

            <option value="PREVIOUS_WORK">
                Previous Work
            </option>

            <option value="INSPIRATION">
                Inspiration
            </option>
            </select>
        </label>

        <p>
            Showing {filteredItems.length} of{" "}
            {items.length} images
        </p>
        </div>




      {filteredItems.length === 0 ? (
        <p>
            {items.length === 0
            ? "No gallery items yet."
            : "No images in this category."}
        </p>
      ) : (
        <div className="gallery-grid">
          {filteredItems.map((item) => (
            <article
            key={item.id}
            className="gallery-card"
            >
            <GalleryImage
                filename={item.image_url}
                description={item.description}
                token={token}
            />

            {editingItemId === item.id ? (
                <GalleryEditForm
                key={item.id}
                item={item}
                token={token}
                onUpdated={(updatedItem) => {
                    setItems((previous) =>
                    previous.map((current) =>
                        current.id === updatedItem.id
                        ? updatedItem
                        : current
                    )
                    );

                    setEditingItemId(null);
                }}
                onCancel={() => setEditingItemId(null)}
                />
            ) : (
                <>
                <h3>Gallery Item #{item.id}</h3>

                <p>{item.description}</p>

                <p>
                    <strong>Category:</strong>{" "}
                    {item.item_type === "PREVIOUS_WORK"
                    ? "Previous Work"
                    : "Inspiration"}
                </p>
                
                <div className="gallery-actions">
                <button
                    type="button"
                    onClick={() => setEditingItemId(item.id)}
                    disabled={
                    editingItemId !== null ||
                    deletingItemId !== null
                    }
                >
                    Edit
                </button>

                <button
                    type="button"
                    className="gallery-delete-button"
                    onClick={() => handleDeleteItem(item)}
                    disabled={
                    deletingItemId !== null ||
                    editingItemId !== null
                    }
                >
                    {deletingItemId === item.id
                    ? "Deleting..."
                    : "Delete"}
                </button>
                </div>

                </>
            )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default GalleryManager;
