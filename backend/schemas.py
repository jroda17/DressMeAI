from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class ClothingAnalysis(BaseModel):
    type: str
    color: str
    warmth: str = "media"
    style_tags: List[str] = Field(default_factory=list)
    season: List[str] = Field(default_factory=list)
    occasions: List[str] = Field(default_factory=list)
    description: str


class ClothingItemResponse(BaseModel):
    id: int
    filename: str
    image_path: str
    type: str
    color: str
    warmth: str
    style_tags: List[str]
    season: List[str]
    occasions: List[str]
    description: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OutfitGenerateRequest(BaseModel):
    occasion: str
    weather: str
    extra_notes: str = ""


class ClothingWarmthUpdateRequest(BaseModel):
    warmth: str


class OutfitGenerateResponse(BaseModel):
    selected_ids: List[int]
    explanation: str
    styling_tips: List[str]


class StyleProfileUpdateRequest(BaseModel):
    liked_styles: Optional[List[str]] = None
    disliked_styles: Optional[List[str]] = None
    preferred_colors: Optional[List[str]] = None
    preferred_occasions: Optional[List[str]] = None
    notes: Optional[str] = None


class StyleProfileResponse(BaseModel):
    id: int
    liked_styles: List[str]
    disliked_styles: List[str]
    preferred_colors: List[str]
    preferred_occasions: List[str]
    notes: str

    model_config = ConfigDict(from_attributes=True)
