# EcoSort AI — AI-Based Waste Classification

A beginner-friendly B.E. 1st Semester AI & ML IDT project. It uses a Teachable Machine image model and TensorFlow.js to classify waste images in a browser.

## Features
- Upload an image of waste
- Use a webcam (HTTPS or localhost required)
- AI prediction with confidence percentages
- Disposal suggestion
- Four suggested categories: Biodegradable, Recyclable, Hazardous/E-waste, General

## 1. Requirements
- Laptop with internet connection
- VS Code
- Google Chrome
- Teachable Machine account (free)
- Waste photos for training

No Arduino or paid hardware is required.

## 2. Train your AI model
1. Open https://teachablemachine.withgoogle.com/
2. Select **Get Started → Image Project → Standard image model**.
3. Create four classes with these exact names:
   - Biodegradable
   - Recyclable
   - Hazardous
   - General
4. Add at least 30–50 varied images to each class. More varied, correctly labelled images generally improve results.
5. Make sure the images show different backgrounds, angles, lighting and examples.
6. Click **Train Model**.
7. Click **Export Model → Tensorflow.js → Upload my model**.
8. Copy the model URL provided by Teachable Machine.

Important: Use images you have permission to use. Do not train hazardous category on unsafe handling; use safe photos of batteries/electronics only.

## 3. Run in VS Code
1. Extract the ZIP file.
2. Open the `AI_Waste_Classification_Project` folder in VS Code.
3. Open `index.html` with the **Live Server** extension, or run a local web server.
4. Paste your Teachable Machine model URL into the box on the page.
5. Click **Load AI model**.
6. Upload a waste image or click **Use camera**.
7. Click **Classify waste**.

The model URL must be public/shareable. An internet connection is required to load TensorFlow.js and the hosted model.

## 4. Run using Python (optional local server)
If Python is installed, open the VS Code terminal in this folder and run:

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in Chrome. Press Ctrl+C in the terminal to stop the server.

## 5. Upload to GitHub
1. Sign in at https://github.com/
2. Click **New repository**.
3. Repository name: `ai-waste-classification`
4. Choose Public (if your faculty requires a public link).
5. Click **Create repository**.
6. In the repository page choose **Add file → Upload files**.
7. Upload `index.html`, `style.css`, `script.js`, `README.md`, `AI_Waste_Classification_Report.pdf` and the `model` folder if you downloaded your model files.
8. Click **Commit changes**.

### Publish as a live website with GitHub Pages
1. Open repository **Settings → Pages**.
2. Under Build and deployment, select **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`.
4. Click **Save** and wait for the published URL to appear.
5. Open the URL and paste your Teachable Machine model URL.

Do not upload private information or images of people without permission.

## 6. Project folder structure
```text
AI_Waste_Classification_Project/
├── index.html
├── style.css
├── script.js
├── README.md
├── AI_Waste_Classification_Report.pdf
└── model/
    └── Add exported model files here if you choose to host them in GitHub
```

## 7. Important limitations
- The classifier is a student prototype, not a certified waste-management system.
- Predictions depend on the quality and coverage of training images.
- Some items are mixed-material or locally classified differently.
- Never rely on this prototype to decide how to handle unknown chemicals, medical waste or damaged batteries. Follow official local guidance.
- The app displays the model's top class; confidence is not a guarantee of correctness.

## 8. Suggested improvement
Collect feedback from students and housekeeping staff. Record incorrect predictions, add better labelled images, retrain the model and compare the results before and after improvement.
