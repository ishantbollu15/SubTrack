from fastapi import FastAPI

app = FastAPI(title="SubTrack API")


@app.get("/")
def root():
    return {"message": "SubTrack API is running"}


@app.get("/health")
def health():
    return {"status": "ok"}