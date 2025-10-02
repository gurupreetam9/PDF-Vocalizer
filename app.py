import os
import shutil
import io
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import fitz  # PyMuPDF
import nltk
from nltk.tokenize import sent_tokenize
from TTS.api import TTS
from pdf2image import convert_from_path
import pytesseract
from pydub import AudioSegment

# -------------------------
# Setup NLTK
# -------------------------
try:
    nltk.data.find("tokenizers/punkt")
except LookupError:
    nltk.download("punkt")
try:
    nltk.data.find("tokenizers/punkt_tab")
except LookupError:
    nltk.download("punkt_tab")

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
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# -------------------------
# Endpoint: Get sentences + audio blobs (not saved to disk)
# -------------------------
@app.post("/pdf-to-audio/")
async def pdf_to_audio_endpoint(
    pdf: UploadFile = File(...),
    page_number: int = Form(0)  # 0-indexed
):
    # Save uploaded PDF temporarily
    pdf_path = os.path.join(UPLOAD_DIR, pdf.filename)
    with open(pdf_path, "wb") as f:
        shutil.copyfileobj(pdf.file, f)

    # Extract text (OCR if scanned)
    if is_scanned_pdf(pdf_path, page_number):
        text = ocr_pdf(pdf_path, page_number)
    else:
        text = extract_pdf_text(pdf_path, page_number)

    sentences = split_text_into_sentences(text)
    response_data = []

    for idx, sentence in enumerate(sentences):
        temp_wav = f"temp_{idx}.wav"
        tts.tts_to_file(text=sentence, file_path=temp_wav)

        # Convert to blob
        with open(temp_wav, "rb") as f:
            audio_bytes = f.read()

        duration_ms = len(AudioSegment.from_wav(io.BytesIO(audio_bytes)))

        response_data.append({
            "text": sentence,
            "audio_blob": audio_bytes.hex(),  # send as hex (frontend can convert back)
            "duration_ms": duration_ms
        })

        os.remove(temp_wav)  # cleanup

    return JSONResponse(response_data)

# -------------------------
# Endpoint: Direct stream (single text → audio)
# -------------------------
@app.post("/tts-stream/")
async def tts_stream_endpoint(text: str = Form(...)):
    temp_wav = "temp_stream.wav"
    tts.tts_to_file(text=text, file_path=temp_wav)

    def iterfile():
        with open(temp_wav, "rb") as f:
            yield from f
        os.remove(temp_wav)

    return StreamingResponse(iterfile(), media_type="audio/wav")

# -------------------------
# Run Server
# -------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
