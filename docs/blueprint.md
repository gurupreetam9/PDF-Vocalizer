# **App Name**: PDF Vocalizer

## Core Features:

- PDF Upload: Allows users to upload PDF files from their local machine with size and type validation (max 20MB, PDF only).
- PDF Display: Renders the uploaded PDF within an embedded viewer using pdf.js, providing scrolling and zoom functionalities.
- Text Extraction: Extract all text from PDF using optical character recognition to prepare audio
- Read Aloud: Submits the PDF to a backend TTS service and orchestrates using the backend service as a tool, returning an audio file or an error notification.
- Audio Playback: Provides an HTML5 audio player to play, pause, and control the generated audio with responsive controls.
- Progress Indicator: Displays a loading spinner while the backend processes the PDF and sends the audio.
- Download Audio: Allows users to download the generated audio file directly from the frontend.

## Style Guidelines:

- Primary color: Light blue (#64B5F6) to evoke a sense of calm and clarity associated with reading.
- Background color: Very light blue (#E3F2FD) providing a gentle contrast.
- Accent color: Deep sky blue (#0277BD) for buttons and interactive elements.
- Body and headline font: 'PT Sans' (sans-serif) to ensure excellent readability on screen.
- Use simple, line-based icons for upload, playback, and download actions to provide a consistent, clean interface.
- Implement a responsive, single-page layout that adapts smoothly to both desktop and mobile screen sizes, with a clear focus on the PDF viewer and audio player sections.
- Incorporate subtle fade-in animations when transitioning between the PDF viewer and audio player stages, enhancing the user experience with smooth, non-disruptive visual feedback.