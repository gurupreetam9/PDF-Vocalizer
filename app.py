import os
import shutil
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import fitz  # PyMuPDF
import nltk
from nltk.tokenize import sent_tokenize
from TTS.api import TTS
from pydub import AudioSegment
from pdf2image import convert_from_path
import pytesseract

# -------------------------
# Setup NLTK
# -------------------------
try:
    nltk.data.find("tokenizers/punkt")
except LookupError:
    nltk.download("punkt")

# -------------------------
# Environment Variables
# -------------------------
os.environ["TTS_MODEL_DIR"] = r"D:\PDFSpeaker\models"
os.environ["IMAGEIO_FFMPEG_EXE"] = r"C:\ffmpeg-8.0-full_build\bin\ffmpeg.exe"

# -------------------------
# Initialize TTS
# -------------------------
tts = TTS(model_name="tts_models/en/ljspeech/vits--neon", progress_bar=False, gpu=False)

# -------------------------
# Helper Functions
# -------------------------
def extract_pdf_text(pdf_path, page_number=None):
    doc = fitz.open(pdf_path)
    text = ""
    if page_number is not None:
        if page_number < 0 or page_number >= len(doc):
            raise ValueError("Page number out of range")
        text += doc[page_number].get_text("text") + "\n"
    else:
        for page in doc:
            text += page.get_text("text") + "\n"
    return text.strip()

def is_scanned_pdf(pdf_path, page_number=None):
    doc = fitz.open(pdf_path)
    if page_number is not None:
        if page_number < 0 or page_number >= len(doc):
            raise ValueError("Page number out of range")
        return not bool(doc[page_number].get_text("text").strip())
    for page in doc:
        if page.get_text("text").strip():
            return False
    return True

def ocr_pdf(pdf_path, page_number=None):
    if page_number is not None:
        images = convert_from_path(pdf_path, first_page=page_number+1, last_page=page_number+1)
    else:
        images = convert_from_path(pdf_path)
    text = ""
    for img in images:
        text += pytesseract.image_to_string(img) + "\n"
    return text.strip()

def split_text_into_sentences(text):
    return sent_tokenize(text)

# -------------------------
# FastAPI App
# -------------------------
app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)


UPLOAD_DIR = "uploads"
AUDIO_DIR = "audio_sentences"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(AUDIO_DIR, exist_ok=True)

@app.post("/pdf-to-audio/")
async def pdf_to_audio_endpoint(
    pdf: UploadFile = File(...),
    page_number: int = Form(0)  # 0-indexed
):
    # Save uploaded PDF
    pdf_path = os.path.join(UPLOAD_DIR, pdf.filename)
    with open(pdf_path, "wb") as f:
        shutil.copyfileobj(pdf.file, f)

    # Extract text (or OCR)
    if is_scanned_pdf(pdf_path, page_number):
        text = ocr_pdf(pdf_path, page_number)
    else:
        text = extract_pdf_text(pdf_path, page_number)

    sentences = split_text_into_sentences(text)
    response_data = []

    for idx, sentence in enumerate(sentences):
        audio_filename = f"{pdf.filename}_page{page_number}_{idx}.wav"
        audio_path = os.path.join(AUDIO_DIR, audio_filename)
        tts.tts_to_file(text=sentence, file_path=audio_path)
        duration_ms = len(AudioSegment.from_wav(audio_path))

        response_data.append({
            "text": sentence,
            "audio_file": audio_filename,  # frontend can fetch from /audio-files/<filename>
            "duration_ms": duration_ms
        })

    return JSONResponse(response_data)

# -------------------------
# Serve Audio Files
# -------------------------
from fastapi.staticfiles import StaticFiles
app.mount("/audio-files", StaticFiles(directory=AUDIO_DIR), name="audio-files")

# -------------------------
# Run Server
# -------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
