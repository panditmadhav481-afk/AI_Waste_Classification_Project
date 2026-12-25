from pathlib import Path

import numpy as np
from flask import Flask, jsonify, request, send_from_directory
from PIL import Image, ImageOps

BASE_DIR = Path(__file__).resolve().parent
SITE_DIR = BASE_DIR.parent
MODEL_PATH = BASE_DIR / "model" / "model_unquant.tflite"
LABELS_PATH = BASE_DIR / "model" / "labels.txt"

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024


def model_ready():
    return MODEL_PATH.exists() and LABELS_PATH.exists()


def load_labels():
    # Teachable Machine writes lines like "0 Biodegradable"
    lines = LABELS_PATH.read_text(encoding="utf-8").splitlines()
    return [line.split(" ", 1)[-1].strip() for line in lines if line.strip()]


def classify(file):
    from ai_edge_litert.interpreter import Interpreter

    image = Image.open(file).convert("RGB")
    image = ImageOps.fit(image, (224, 224))
    data = np.asarray(image, dtype=np.float32) / 127.5 - 1.0

    interpreter = Interpreter(model_path=str(MODEL_PATH))
    interpreter.allocate_tensors()
    interpreter.set_tensor(interpreter.get_input_details()[0]["index"], data[None])
    interpreter.invoke()
    scores = interpreter.get_tensor(interpreter.get_output_details()[0]["index"])[0]

    return [{"className": name, "probability": float(score)}
            for name, score in zip(load_labels(), scores)]


@app.get("/")
def home():
    return send_from_directory(SITE_DIR, "index.html")


@app.get("/<any('script.js', 'style.css'):name>")
def assets(name):
    return send_from_directory(SITE_DIR, name)


@app.get("/health")
def health():
    return jsonify(status="ok", model=model_ready())


@app.post("/predict")
def predict():
    if not model_ready():
        return jsonify(error="Model files are missing in backend/model"), 503
    file = request.files.get("image")
    if not file:
        return jsonify(error="Please choose an image"), 400
    try:
        return jsonify(predictions=classify(file))
    except (OSError, ValueError):
        app.logger.exception("Prediction failed")
        return jsonify(error="Could not classify this image"), 400


if __name__ == "__main__":
    app.run()
