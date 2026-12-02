
const API_BASE_URL = "http://127.0.0.1:8000";

export type GalleryItemType =
  | "PREVIOUS_WORK"
  | "INSPIRATION";

export type GalleryItem = {
  id: number;
  image_url: string;
  description: string;
  item_type: GalleryItemType;
  created_at: string;
};

export type GalleryItemUpdate = {
  description?: string;
  item_type?: GalleryItemType;
};

async function readApiError(
  response: Response
): Promise<Error> {
  const data = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    return new Error("Session expired or access denied.");
  }

  if (typeof data?.detail === "string") {
    return new Error(data.detail);
  }

  return new Error(
    `Request failed (${response.status}).`
  );
}

// Retrieve gallery records.
export async function getGalleryItems(
  token: string
): Promise<GalleryItem[]> {
  const response = await fetch(
    `${API_BASE_URL}/gallery/`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

// Upload an image and create its gallery record.
export async function uploadGalleryImage(
  file: File,
  description: string,
  itemType: GalleryItemType,
  token: string
): Promise<GalleryItem> {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("description", description);
  formData.append("item_type", itemType);

  const response = await fetch(
    `${API_BASE_URL}/gallery/upload`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

// Retrieve image bytes through our protected endpoint.
export async function getGalleryImage(
  filename: string,
  token: string
): Promise<Blob> {
  const response = await fetch(
    `${API_BASE_URL}/gallery/images/${encodeURIComponent(filename)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.blob();
}

// Update gallery metadata.
export async function updateGalleryItem(
  itemId: number,
  data: GalleryItemUpdate,
  token: string
): Promise<GalleryItem> {
  const response = await fetch(
    `${API_BASE_URL}/gallery/${itemId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }

  return response.json();
}

// Delete a gallery item and its stored image.
export async function deleteGalleryItem(
  itemId: number,
  token: string
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/gallery/${itemId}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    throw await readApiError(response);
  }
}
