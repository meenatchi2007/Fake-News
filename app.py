from flask import Flask, request, jsonify, render_template
import pickle
import re
import string
import os

# Use absolute paths so the app works from any working directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(
    __name__,
    template_folder=os.path.join(BASE_DIR, 'templates'),
    static_folder=os.path.join(BASE_DIR, 'static')
)

# ── Load model & vectorizer ────────────────────────────────────────────────────
MODEL_PATH      = os.path.join(BASE_DIR, 'model.pkl')
VECTORIZER_PATH = os.path.join(BASE_DIR, 'vectorizer.pkl')

def load_artifacts():
    if not os.path.exists(MODEL_PATH) or not os.path.exists(VECTORIZER_PATH):
        raise FileNotFoundError("model.pkl or vectorizer.pkl not found. Run: python train_model.py")
    with open(MODEL_PATH, 'rb') as f:
        model = pickle.load(f)
    with open(VECTORIZER_PATH, 'rb') as f:
        vectorizer = pickle.load(f)
    return model, vectorizer

try:
    model, vectorizer = load_artifacts()
    print("[OK] Model and vectorizer loaded successfully.")
except FileNotFoundError as e:
    print(f"[WARNING] {e}")
    model, vectorizer = None, None

# ── Text cleaning ──────────────────────────────────────────────────────────────
def clean_text(text):
    text = str(text).lower()
    text = re.sub(r'\[.*?\]', '', text)
    text = re.sub(r'https?://\S+|www\.\S+', '', text)
    text = re.sub(r'<.*?>+', '', text)
    text = re.sub(r'[%s]' % re.escape(string.punctuation), '', text)
    text = re.sub(r'\n', ' ', text)
    text = re.sub(r'\w*\d\w*', '', text)
    return text.strip()

# ── Routes ─────────────────────────────────────────────────────────────────────
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if model is None or vectorizer is None:
        return jsonify({'error': 'Model not loaded. Run: python train_model.py'}), 503

    data = request.get_json()
    if not data or not data.get('text', '').strip():
        return jsonify({'error': 'Please provide news text.'}), 400

    text = clean_text(data['text'])
    if len(text) < 10:
        return jsonify({'error': 'Text is too short for analysis.'}), 400

    features     = vectorizer.transform([text])
    prediction   = model.predict(features)[0]
    probabilities = model.predict_proba(features)[0]

    label      = 'REAL' if prediction == 1 else 'FAKE'
    confidence = round(float(max(probabilities)) * 100, 2)

    return jsonify({
        'prediction': label,
        'confidence': confidence,
        'real_prob':  round(float(probabilities[1]) * 100, 2),
        'fake_prob':  round(float(probabilities[0]) * 100, 2),
    })

if __name__ == '__main__':
    print("\nServer running at: http://127.0.0.1:5000\n")
    app.run(debug=True, host='127.0.0.1', port=5000, use_reloader=False)
