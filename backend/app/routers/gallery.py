
import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.dependencies import get_current_admin

from app.schemas.gallery import (
    GalleryItemUpdate,
    GalleryItemResponse,
)

from app.services.gallery_service import (
    GalleryService,
    DuplicateGalleryImageError,
)

from app.services.image_storage_service import (
    safe_delete_gallery_image,
)

router = APIRouter(
    prefix="/gallery",
    tags=["Gallery"],
    dependencies=[Depends(get_current_admin)]
)



@router.get("/", response_model=list[GalleryItemResponse])
def get_gallery_items(db: Session = Depends(get_db)):
    service = GalleryService(db)
    return service.get_gallery_items()


@router.get("/{item_id}", response_model=GalleryItemResponse)
def get_gallery_item(
    item_id: int,
    db: Session = Depends(get_db),
):
    service = GalleryService(db)
    gallery_item = service.get_gallery_item(item_id)

    if gallery_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gallery item not found",
        )

    return gallery_item


@router.patch("/{item_id}", 
              response_model=GalleryItemResponse,)
def update_gallery_item(
    item_id: int,
    gallery_update: GalleryItemUpdate,
    db: Session = Depends(get_db),
):
    service = GalleryService(db)

    try:
        gallery_item = service.update_gallery_item(
            item_id, gallery_update
        )
    except DuplicateGalleryImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    if gallery_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gallery item not found",
        )

    return gallery_item


@router.delete(
    "/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_gallery_item(
    item_id: int,
    db: Session = Depends(get_db),
):
    service = GalleryService(db)

    # 1. Retrieve the gallery item.
    gallery_item = service.get_gallery_item(item_id)

    if gallery_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gallery item not found",
        )

    # 2. Remember its image filename.
    image_filename = gallery_item.image_url

    # 3. Delete the database record.
    if not service.delete_gallery_item(item_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gallery item not found",
    )

    # 4. Delete the physical file only if it
    # follows our generated filename format.
    if re.fullmatch(
        r"[0-9a-f]{32}\.(jpg|png|webp)",
        image_filename,
    ):
        safe_delete_gallery_image(image_filename)
