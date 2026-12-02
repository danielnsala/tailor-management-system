
import logging
from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)

from app.core.dependencies import get_current_admin
from app.services.image_storage_service import (
    InvalidImageError,
    save_gallery_image,
)

from fastapi import Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.gallery import (
    GalleryDescription,
    GalleryItemCreate,
    GalleryItemResponse,
)
from app.models.gallery_item import GalleryItemType
from app.services.gallery_service import (
    GalleryService,
    DuplicateGalleryImageError,
)
from app.services.image_storage_service import (
    safe_delete_gallery_image,
)
from fastapi.responses import FileResponse
from pathlib import Path

from app.services.image_storage_service import UPLOAD_DIR

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/gallery",
    tags=["Gallery"],
    dependencies=[Depends(get_current_admin)],
)



@router.post(
    "/upload",
    response_model=GalleryItemResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_gallery_image(
    file: UploadFile = File(...),
    description: GalleryDescription = Form(...),
    item_type: GalleryItemType = Form(...),
    db: Session = Depends(get_db),
):
    filename = None

    try:
        # 1. Save the actual image.
        filename = await save_gallery_image(file)

        # 2. Prepare the database record.
        gallery_data = GalleryItemCreate(
            image_url=filename,
            description=description,
            item_type=item_type,
        )

        # 3. Reuse the existing GalleryService.
        gallery_service = GalleryService(db)

        gallery_item = gallery_service.create_gallery_item(
            gallery_data
        )

        # 4. Return the complete gallery record.
        return gallery_item

    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    
    except DuplicateGalleryImageError as exc:
        if filename is not None:
            safe_delete_gallery_image(filename)

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    except Exception:
        db.rollback()

        if filename is not None:
            try:
                existing_item = (
                    GalleryService(db)
                    .get_gallery_item_by_image_url(filename)
                )

                if existing_item is None:
                    safe_delete_gallery_image(filename)

            except Exception:
                logger.exception(
                    "Could not verify gallery image "
                    "ownership during cleanup: %s",
                    filename,
                )

        raise

    finally:
        await file.close()


@router.get("/images/{filename}")
def get_gallery_image(
    filename: str,
    db: Session = Depends(get_db)
):
    # Only allow filenames, not directory paths.
    if Path(filename).name != filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename.",
        )

    # Confirm that this is a generated image filename.
    import re

    if not re.fullmatch(
        r"[0-9a-f]{32}\.(jpg|png|webp)",
        filename,
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    file_path = UPLOAD_DIR / filename

    if not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )
    
    gallery_service = GalleryService(db)

    gallery_item = (
        gallery_service.get_gallery_item_by_image_url(
            filename
        )
    )

    if gallery_item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found in gallery.",
        )


    return FileResponse(
        path=file_path,
        media_type={
            ".jpg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
        }[file_path.suffix],
        headers={"Cache-Control": "private, no-store"},
    )

