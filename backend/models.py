from datetime import datetime

from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.dialects.sqlite import JSON
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ClothingItem(Base):
    __tablename__ = "clothing_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    filename: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    image_path: Mapped[str] = mapped_column(String(500), nullable=False)
    type: Mapped[str] = mapped_column(String(100), nullable=False)
    color: Mapped[str] = mapped_column(String(100), nullable=False)
    warmth: Mapped[str] = mapped_column(String(20), nullable=False, default="media")
    style_tags: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    season: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    occasions: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)


class StyleProfile(Base):
    __tablename__ = "style_profile"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True, default=1)
    liked_styles: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    disliked_styles: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    preferred_colors: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    preferred_occasions: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
