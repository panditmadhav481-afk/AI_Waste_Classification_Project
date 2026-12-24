from pathlib import Path
import numpy as np
from flask import Flask, render_template, request
from werkzeug.utils import secure_filename
from PIL import Image
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "static" / "uploads"
MODEL_PATH = BASE_DIR / "model" / "waste_classifier.keras"
LABELS_PATH = BASE_DIR / "model" / "class_names.txt"
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

def load_labels():
    if not LABELS_PATH.exists():
        return []
    return [line.strip() for line in LABELS_PATH.read_text().splitlines() if line.strip()]

def classify(image_path):
    if not MODEL_PATH.exists():
        raise RuntimeError("Model not found. Run train_model.py first.")
    model = load_model(MODEL_PATH)
    labels = load_labels()
    image = Image.open(image_path).convert("RGB").resize((224, 224))
    array = np.asarray(image, dtype=np.float32)
    array = np.expand_dims(array, axis=0)
    array = preprocess_input(array)
    scores = model.predict(array, verbose=0)[0]
    best_index = int(np.argmax(scores))
    label = labels[best_index] if best_index < len(labels) else f"Class {best_index}"
    return label, float(scores[best_index]) * 100

@app.route("/", methods=["GET", "POST"])
def index():
    result = None
    error = None
    image_url = None
    if request.method == "POST":
        uploaded = request.files.get("waste_image")
        if not uploaded or uploaded.filename == "":
            error = "Please choose an image."
        elif not allowed_file(uploaded.filename):
            error = "Upload a PNG, JPG, JPEG, or WEBP image."
        else:
            filename = secure_filename(uploaded.filename)
            # Avoid overwriting a previous upload.
            import uuid
            filename = f"{uuid.uuid4().hex}_{filename}"
            path = UPLOAD_DIR / filename
            uploaded.save(path)
            image_url = f"/static/uploads/{filename}"
            try:
                label, confidence = classify(path)
                result = {"label": label, "confidence": round(confidence, 2)}
            except Exception as exc:
                error = str(exc)
    return render_template("index.html", result=result, error=error, image_url=image_url)

if __name__ == "__main__":
    app.run(debug=True)

