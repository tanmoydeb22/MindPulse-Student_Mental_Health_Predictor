<div align="center">

<img src="frontend/logo.svg" alt="MindPulse Logo" width="88" height="88" />

# MindPulse — Student Mental Health Score Predictor

**Wellbeing & Screen Balance powered by Machine Learning, FastAPI & Modern Web UI**

[![Python](https://img.shields.io/badge/Python-3.10%2B-059669?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-047857?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-Random%20Forest-10B981?style=for-the-badge&logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![HTML CSS JS](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JS-065F46?style=for-the-badge&logo=javascript&logoColor=white)](#frontend-features)
[![Test R²](https://img.shields.io/badge/Test%20R%C2%B2-0.90-16A34A?style=for-the-badge)](#model-performance)

</div>

---

## Overview

**MindPulse** is an end-to-end Machine Learning web application that predicts a student's **Mental Health Score** (`0–10` scale) based on demographics, social media behavior, daily routine, and stress level.

It combines a **tuned Random Forest Regression pipeline** trained on 5,000 student profiles, a **FastAPI** prediction service, and a responsive **Bottle Green** HTML/CSS/JS frontend with live animations.

---

## Features

### Machine Learning Pipeline (`ML_Projects.ipynb`)
- Trained on **5,000 student records** across **12 behavioral, lifestyle, and demographic features**.
- Full `scikit-learn` `Pipeline` + `ColumnTransformer` preprocessing saved directly to `Mental_Health_Pipeline.pkl`:
  - **Skewed Numeric (`Study_Hours`):** Square-root transform (`FunctionTransformer(np.sqrt)`) + `StandardScaler`
  - **Numeric (`Age`, `Avg_Daily_Usage_Hours`, `Daily_Unlocks`, `Sleep_Hours_Per_Night`, `Physical_Activity_Hours`):** `StandardScaler`
  - **Ordinal (`Stress_Level`):** `OrdinalEncoder` (`Low` → `Medium` → `High` → `Very High`)
  - **Nominal (`Gender`, `Academic_Level`, `Most_Used_Platform`, `Purpose_Of_Use`, `Country`):** `OneHotEncoder(handle_unknown="ignore")`
- Hyperparameter tuning via 5-fold `RandomizedSearchCV` (`n_estimators=500`, `max_depth=25`, `max_features="log2"`, `min_samples_split=5`).

### Backend API (`main.py`)
- Built with **FastAPI** + **Pydantic** strict input validation and range constraints.
- CORS enabled for seamless browser communication.
- Interactive Swagger documentation available out of the box at `/docs`.

### Frontend Features (`frontend/`)
- Pure **HTML5, CSS3, and Vanilla ES6+ JavaScript** (zero external UI framework dependencies).
- **Signature Bottle Green Dark Mode** (default) with one-click **Botanical Sage Light Mode** toggle.
- Fully responsive layout for **Desktop, Tablet, and Mobile**.
- **Interactive Controls:**
  - Custom searchable dropdowns (`Country`, `Gender`, `Academic Level`, `Purpose of Use`).
  - Individual platform selector chips for all 12 platforms that light up in each platform's brand colors when selected.
  - 4-segment **Current Stress Level** selector bar (`Low`, `Medium`, `High`, `Very High`).
  - Clean placeholder-guided numeric inputs with inline unit badges and per-field validation.
- **4-State Animated Result Stage:**
  - `Idle` → breathing instrument dial awaiting input.
  - `Loading` → concentric pulsing orbit animation while calling `/predict`.
  - `Result` → choreographed spectrum arc sweep, gliding marker orb, animated score count-up, wellbeing signal band, and local prediction history (`localStorage`).
  - `Error` → clean retry state with silent background backend warm-up on page load (ideal for Render free-tier cold starts).

---

## Model Performance

Evaluated on an 80/20 train-test split of `Student Social Media And Mental Health Impact.csv` (`Mental_Health_Score` range: `3.6 – 9.4`, mean: `6.23`):

| Model | Test R² | Train R² | MAE | RMSE |
| :--- | :---: | :---: | :---: | :---: |
| Linear Regression | `0.7514` | `0.7438` | `0.5200` | `0.6662` |
| Random Forest (Default) | `0.8997` | `0.9848` | `0.3039` | `0.4231` |
| **Random Forest (Tuned — Deployed)** | **`0.8997`** | **`0.9636`** | **`0.3149`** | **`0.4232`** |

### Key Dataset Correlations with Mental Health Score

| Feature | Correlation (r) | Direction |
| :--- | :---: | :--- |
| `Avg_Daily_Usage_Hours` | `-0.82` | Higher screen time → Lower score |
| `Daily_Unlocks` | `-0.79` | More frequent unlocks → Lower score |
| `Sleep_Hours_Per_Night` | `+0.77` | Better sleep → Higher score |
| `Study_Hours` | `+0.75` | Consistent study → Higher score |
| `Physical_Activity_Hours` | `+0.52` | More activity → Higher score |

---

## Project Structure

```text
MindPulse-Student_Mental_Health_Predictor/
├── main.py                                           # FastAPI prediction backend
├── Mental_Health_Pipeline.pkl                        # Serialized scikit-learn pipeline
├── ML_Projects.ipynb                                 # EDA, preprocessing, training & tuning
├── Student Social Media And Mental Health Impact.csv # Dataset (5,000 rows, 13 columns)
├── requirements.txt                                  # Python dependencies
├── .gitignore                                        # Ignored cache, venv & editor files
├── README.md                                         # Project documentation
└── frontend/
    ├── index.html                                    # Main responsive UI markup
    ├── style.css                                     # Bottle Green & Sage Light themes + animations
    ├── script.js                                     # Form validation, custom dropdowns & API client
    └── logo.svg                                      # Custom MindPulse SVG emblem & favicon
```

---

## Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/tanmoydeb22/MindPulse-Student_Mental_Health_Predictor.git
cd MindPulse-Student_Mental_Health_Predictor
```

### 2. Create & Activate a Virtual Environment
**Windows (PowerShell):**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the FastAPI Backend
```bash
uvicorn main:app --reload
```
- API Root: `http://127.0.0.1:8000/`
- Swagger UI Docs: `http://127.0.0.1:8000/docs`

> **Deploying on Render?** Set the Start Command to `uvicorn main:app --host 0.0.0.0 --port $PORT`, then update `API_BASE` on line 5 of `frontend/script.js` to your Render service URL.

### 5. Launch the Frontend
- **Quickest:** Open `frontend/index.html` directly in your browser.
- **Local HTTP Server (recommended):**
  ```bash
  python -m http.server 5500 --directory frontend
  ```
  Then open `http://127.0.0.1:5500` in your browser.

---

## API Reference

### `GET /`
Health check endpoint.
```json
"Hello! Welcome to the Mental Health Prediction API."
```

### `POST /predict`
Returns the predicted mental health score for a student profile.

**Request Body:**
```json
{
  "age": 21,
  "gender": "Male",
  "country": "India",
  "Academic_Level": "Undergraduate",
  "Most_Used_Platform": "Instagram",
  "Purpose_Of_Use": "Entertainment",
  "Avg_Daily_Usage_Hours": 2.0,
  "Daily_Unlocks": 100,
  "Study_Hours": 6,
  "Physical_Activity_Hours": 1.0,
  "Sleep_Hours_Per_Night": 7.0,
  "Stress_Level": "High"
}
```

**Response (`200 OK`):**
```json
{
  "prediction": 7.39
}
```

---

## Disclaimer

This application is built for **educational and data science demonstration purposes**. Predictions are statistical estimates derived from survey-style student data and should not be used as medical or clinical mental health advice.

---

<div align="center">
  Built with 💚 by <a href="https://github.com/tanmoydeb22"><strong>Tanmoy Chandra Deb</strong></a>
</div>
