from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import models  # noqa: F401  (registers the models)
from app.database import Base, engine, get_db
from app.routes import auth

Base.metadata.create_all(bind=engine)

app = FastAPI(title="SubTrack API")

app.include_router(auth.router)


@app.get("/")
def root():
    return {"message": "SubTrack API is running"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/db-check")
def db_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"database": "connected"}