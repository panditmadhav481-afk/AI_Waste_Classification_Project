// EcoSort AI - Teachable Machine image classification
let model = null;
let selectedImage = null;
let webcamStream = null;
const $ = (id) => document.getElementById(id);

const categoryInfo = {
  biodegradable: {icon:"🍌", title:"Biodegradable", advice:"Place suitable food and garden waste in the wet-waste or compost stream."},
  organic: {icon:"🍌", title:"Biodegradable", advice:"Place suitable food and garden waste in the wet-waste or compost stream."},
  recyclable: {icon:"♻️", title:"Recyclable", advice:"Keep the item clean and dry where possible. Follow your local recycling rules."},
  plastic: {icon:"🧴", title:"Recyclable", advice:"Check the plastic type and local collection rules before recycling."},
  paper: {icon:"📄", title:"Recyclable", advice:"Keep paper and cardboard clean and dry for recycling."},
  hazardous: {icon:"⚠️", title:"Hazardous / E-waste", advice:"Do not put batteries or electronics in ordinary bins. Use an authorised collection point."},
  ewaste: {icon:"🔋", title:"Hazardous / E-waste", advice:"Take electronic waste to an authorised e-waste collection centre."},
  general: {icon:"🗑️", title:"General waste", advice:"Dispose of this item according to your local municipal waste guidelines."},
  trash: {icon:"🗑️", title:"General waste", advice:"Dispose of this item according to your local municipal waste guidelines."}
};

function setStatus(message, good=false) {
  $("modelStatus").textContent = message;
  $("modelStatus").style.background = good ? "#e5f6e9" : "#fff4db";
  $("modelStatus").style.color = good ? "#176b39" : "#875c00";
}

$("loadModelBtn").addEventListener("click", async () => {
  const url = $("modelUrl").value.trim();
  if (!url) return alert("Please paste your Teachable Machine model URL.");
  const cleanUrl = url.endsWith("/") ? url : url + "/";
  try {
    setStatus("Loading model...");
    $("loadModelBtn").disabled = true;
    model = await tmImage.load(cleanUrl + "model.json", cleanUrl + "metadata.json");
    setStatus("AI model loaded", true);
    try { localStorage.setItem("modelUrl", cleanUrl); } catch (e) {}
    $("predictBtn").disabled = !selectedImage;
  } catch (error) {
    console.error(error);
    model = null;
    setStatus("Model failed to load");
    alert("Could not load model. Check the URL and internet connection.");
  } finally {
    $("loadModelBtn").disabled = false;
  }
});

$("uploadBtn").addEventListener("click", () => $("imageInput").click());
$("imageInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return alert("Please choose an image file.");
  if (webcamStream) $("stopCameraBtn").click();
  const image = new Image();
  image.onload = () => {
    selectedImage = image;
    $("preview").innerHTML = "";
    image.style.maxWidth = "100%";
    image.style.maxHeight = "100%";
    image.style.objectFit = "contain";
    $("preview").appendChild(image);
    $("predictBtn").disabled = !model;
  };
  image.src = URL.createObjectURL(file);
});

$("cameraBtn").addEventListener("click", async () => {
  try {
    webcamStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
    $("webcam").srcObject = webcamStream;
    $("webcam").hidden = false;
    $("preview").hidden = true;
    $("stopCameraBtn").hidden = false;
    selectedImage = $("webcam");
    $("predictBtn").disabled = !model;
  } catch (error) {
    alert("Camera access failed. Allow camera permission or use image upload. Camera usually requires HTTPS or localhost.");
  }
});

$("stopCameraBtn").addEventListener("click", () => {
  if (webcamStream) webcamStream.getTracks().forEach(track => track.stop());
  webcamStream = null;
  $("webcam").hidden = true;
  $("preview").hidden = false;
  $("stopCameraBtn").hidden = true;
  selectedImage = null;
  $("predictBtn").disabled = true;
});

$("predictBtn").addEventListener("click", async () => {
  if (!model || !selectedImage) return;
  try {
    $("predictBtn").disabled = true;
    $("predictBtn").textContent = "Analysing...";
    const predictions = await model.predict(selectedImage);
    predictions.sort((a,b) => b.probability - a.probability);
    const best = predictions[0];
    const label = best.className.toLowerCase().replace(/[^a-z]/g, "");
    const info = categoryInfo[label] || guessCategory(label);
    const confidence = Math.round(best.probability * 100);
    $("resultIcon").textContent = info.icon;
    $("resultTitle").textContent = info.title;
    $("resultDescription").textContent = info.advice;
    $("confidenceText").textContent = confidence + "%";
    $("confidenceBar").style.width = confidence + "%";
    $("allPredictions").innerHTML = "<b class='prediction'>Model predictions</b>" +
      predictions.map(p => `<div class="prediction"><span>${escapeHtml(p.className)}</span><b>${Math.round(p.probability*100)}%</b></div>`).join("");
  } catch (error) {
    console.error(error);
    alert("Prediction failed. Please try another image.");
  } finally {
    $("predictBtn").disabled = false;
    $("predictBtn").textContent = "Classify waste";
  }
});

function guessCategory(label) {
  if (/food|leaf|vegetable|fruit|organic|compost/.test(label)) return categoryInfo.biodegradable;
  if (/paper|cardboard|plastic|metal|glass|recycl/.test(label)) return categoryInfo.recyclable;
  if (/battery|electronic|chemical|hazard|ewaste/.test(label)) return categoryInfo.hazardous;
  return categoryInfo.general;
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

// Drag and drop a photo onto the preview box
$("preview").addEventListener("dragover", (e) => e.preventDefault());
$("preview").addEventListener("drop", (e) => {
  e.preventDefault();
  if (!e.dataTransfer.files.length) return;
  $("imageInput").files = e.dataTransfer.files;
  $("imageInput").dispatchEvent(new Event("change"));
});

// Load the last used model automatically
try {
  const saved = localStorage.getItem("modelUrl");
  if (saved) { $("modelUrl").value = saved; $("loadModelBtn").click(); }
} catch (e) {}

// If the Python backend has a model, use it instead of a Teachable Machine URL
fetch("/health").then(r => r.json()).then(info => {
  if (!info.model) return;
  model = {
    predict: async (source) => {
      const canvas = document.createElement("canvas");
      canvas.width = source.videoWidth || source.naturalWidth;
      canvas.height = source.videoHeight || source.naturalHeight;
      canvas.getContext("2d").drawImage(source, 0, 0);
      const form = new FormData();
      form.append("image", await new Promise(done => canvas.toBlob(done, "image/jpeg")), "waste.jpg");
      const response = await fetch("/predict", {method: "POST", body: form});
      if (!response.ok) throw new Error("Prediction request failed");
      return (await response.json()).predictions;
    }
  };
  setStatus("AI model loaded (server)", true);
  $("predictBtn").disabled = !selectedImage;
}).catch(() => {});

// Mobile camera fix
const video = $("webcam");
video.muted = true;
video.autoplay = true;
video.setAttribute("playsinline", "");
video.addEventListener("loadedmetadata", () => video.play().catch(console.error));

// Har phone par model apne aap load ho
if (!$("modelUrl").value) {
  $("modelUrl").value = "https://teachablemachine.withgoogle.com/models/vHPHjkRBj/";
  $("loadModelBtn").click();
}
