import pandas as pd
import numpy as np
import pickle
import os
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
import re
import string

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

# ── Load dataset ───────────────────────────────────────────────────────────────
csv_path = os.path.join('dataset', 'fake_or_real_news.csv')

if not os.path.exists(csv_path):
    print("Dataset not found. Generating a synthetic dataset for demonstration...")

    np.random.seed(42)
    n = 6000

    real_templates = [
        "Scientists confirm that {0} research shows significant progress in {1}.",
        "Government officials announced new policies regarding {0} affecting {1}.",
        "Study published in {0} journal reveals {1} has major impact on public health.",
        "Experts from {0} university found evidence that {1} improves community outcomes.",
        "New report by {0} organization highlights challenges in {1} sector.",
        "According to official data, {0} has increased awareness about {1} this year.",
        "Researchers at {0} discovered that {1} plays a key role in public welfare.",
        "The {0} committee released findings on {1} following months of investigation.",
        "Health authorities confirm {0} efforts on {1} have been reported nationwide.",
        "Economic analysts predict {0} growth in {1} market over next quarter.",
    ]

    fake_templates = [
        "SHOCKING: {0} secretly controls {1} and nobody is talking about it!",
        "BREAKING: {0} EXPOSED for hiding the truth about {1} from the public!",
        "They don't want you to know that {0} causes {1} — share before deleted!",
        "URGENT: {0} is planning to destroy {1} — wake up people!!!",
        "The mainstream media won't tell you that {0} is actually behind {1}.",
        "PROOF: {0} has been lying about {1} for years — see the evidence!",
        "WARNING: {0} is dangerous and {1} is covering it up!",
        "EXCLUSIVE: {0} reveals the dark secret behind {1} that elites hide!",
        "You won't believe what {0} did to {1} — this is outrageous!",
        "ALERT: {0} is being used to manipulate {1} without your knowledge or consent!",
    ]

    subjects = ["government", "scientists", "researchers", "officials", "experts",
                "doctors", "analysts", "authorities", "investigators", "journalists"]
    topics = ["climate change", "vaccines", "economy", "technology", "healthcare",
              "education", "energy", "food safety", "water quality", "air pollution"]

    real_news = []
    fake_news = []

    for i in range(n // 2):
        tmpl = real_templates[i % len(real_templates)]
        s1, s2 = subjects[i % len(subjects)], topics[i % len(topics)]
        real_news.append(tmpl.format(s1, s2))

    for i in range(n // 2):
        tmpl = fake_templates[i % len(fake_templates)]
        s1, s2 = subjects[i % len(subjects)], topics[i % len(topics)]
        fake_news.append(tmpl.format(s1, s2))

    texts  = real_news + fake_news
    labels = ['REAL'] * (n // 2) + ['FAKE'] * (n // 2)

    df = pd.DataFrame({'text': texts, 'label': labels})
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    os.makedirs('dataset', exist_ok=True)
    df.to_csv(csv_path, index=False)
    print(f"Synthetic dataset created with {len(df)} samples.")
else:
    df = pd.read_csv(csv_path)
    print(f"Dataset loaded: {len(df)} rows, columns: {list(df.columns)}")

# ── Normalise columns ──────────────────────────────────────────────────────────
df.columns = df.columns.str.strip().str.lower()

# Detect text column
text_col = next((c for c in df.columns if c in ('text', 'content', 'article', 'news')), None)
if text_col is None:
    # combine title + text if both exist
    if 'title' in df.columns and 'text' in df.columns:
        df['combined'] = df['title'].fillna('') + ' ' + df['text'].fillna('')
        text_col = 'combined'
    else:
        text_col = df.columns[0]
        print(f"Warning: using first column '{text_col}' as text.")

# Detect label column
label_col = next((c for c in df.columns if c in ('label', 'labels', 'class', 'target', 'fake')), None)
if label_col is None:
    label_col = df.columns[-1]
    print(f"Warning: using last column '{label_col}' as label.")

print(f"Using text column: '{text_col}', label column: '{label_col}'")
print("Label distribution:\n", df[label_col].value_counts())

# ── Prepare data ───────────────────────────────────────────────────────────────
df = df[[text_col, label_col]].dropna()
df[text_col] = df[text_col].apply(clean_text)
df = df[df[text_col].str.len() > 10]

# Normalise labels → 0 (FAKE) / 1 (REAL)
raw_labels = df[label_col].astype(str).str.strip().str.upper()
unique_labels = raw_labels.unique()
print("Unique labels found:", unique_labels)

if set(unique_labels).issubset({'REAL', 'FAKE', '1', '0', 'TRUE', 'FALSE'}):
    label_map = {'REAL': 1, 'TRUE': 1, '1': 1, 'FAKE': 0, 'FALSE': 0, '0': 0}
    df['label_enc'] = raw_labels.map(label_map)
else:
    # Fallback: treat first unique label as REAL
    df['label_enc'] = (raw_labels == unique_labels[0]).astype(int)

df = df.dropna(subset=['label_enc'])
df['label_enc'] = df['label_enc'].astype(int)

X = df[text_col].values
y = df['label_enc'].values

# ── Train / test split ─────────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# ── TF-IDF vectorisation ───────────────────────────────────────────────────────
vectorizer = TfidfVectorizer(max_features=10000, stop_words='english', ngram_range=(1, 2))
X_train_tfidf = vectorizer.fit_transform(X_train)
X_test_tfidf  = vectorizer.transform(X_test)

# ── Train Logistic Regression ──────────────────────────────────────────────────
model = LogisticRegression(max_iter=1000, C=1.0, solver='lbfgs')
model.fit(X_train_tfidf, y_train)

# ── Evaluate ───────────────────────────────────────────────────────────────────
y_pred = model.predict(X_test_tfidf)
acc = accuracy_score(y_test, y_pred)
print(f"\nModel Accuracy: {acc * 100:.2f}%")
print("\nClassification Report:")
print(classification_report(y_test, y_pred, target_names=['FAKE', 'REAL']))

# ── Save artefacts ─────────────────────────────────────────────────────────────
with open('model.pkl', 'wb') as f:
    pickle.dump(model, f)

with open('vectorizer.pkl', 'wb') as f:
    pickle.dump(vectorizer, f)

print("\nmodel.pkl and vectorizer.pkl saved successfully.")
print("Run  python app.py  to start the web application.")
