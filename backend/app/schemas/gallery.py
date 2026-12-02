
from datetime import datetime
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
)

from app.models.enums import GalleryItemType


GalleryDescription = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=1000,
    ),
]


class GalleryItemCreate(BaseModel):
    image_url: str = Field(
        min_length=1,
        max_length=500,
    )
    description: GalleryDescription
    item_type: GalleryItemType


class GalleryItemUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    description: GalleryDescription | None = None
    item_type: GalleryItemType | None = None


class GalleryItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: str
    description: str
    item_type: GalleryItemType
    created_at: datetime
