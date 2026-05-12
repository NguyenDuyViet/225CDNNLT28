from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, Text, Float, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.core.database import Base


class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("applications.id"), nullable=False, index=True
    )
    job_description_id: Mapped[int] = mapped_column(
        ForeignKey("job_descriptions.id"), nullable=False, index=True
    )
    candidate_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"), nullable=False, index=True
    )
    questions: Mapped[str] = mapped_column(Text, nullable=False)  # JSON array of questions
    answers: Mapped[str | None] = mapped_column(Text, nullable=True)  # JSON array of answers
    score: Mapped[float] = mapped_column(Float, nullable=True)  # Assessment score 0-100
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    application = relationship("Application", back_populates="assessment")
    job_description = relationship("JobDescription", back_populates="assessments")
    candidate = relationship("User", back_populates="assessments")
