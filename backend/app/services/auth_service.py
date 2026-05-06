from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, get_password_hash, verify_password
from app.models.user import User
from app.schemas.auth import AuthResponse, RegisterRequest


class AuthService:
    def get_by_email(self, db: Session, email: str) -> User | None:
        return db.scalar(select(User).where(User.email == self.normalize_email(email)))

    @staticmethod
    def normalize_email(email: str) -> str:
        return email.strip().lower()

    def register(self, db: Session, payload: RegisterRequest) -> AuthResponse:
        user = User(
            full_name=payload.full_name,
            email=self.normalize_email(payload.email),
            hashed_password=get_password_hash(payload.password),
            role=payload.role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        token = create_access_token(str(user.id))
        return AuthResponse(access_token=token, user=user)

    def authenticate(self, db: Session, email: str, password: str) -> User | None:
        user = self.get_by_email(db, email)
        if not user or not verify_password(password, user.hashed_password):
            return None
        return user if user.is_active else None


auth_service = AuthService()
