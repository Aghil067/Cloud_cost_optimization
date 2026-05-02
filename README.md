# ☁️ CloudOptima — AI-Driven Cloud Cost Optimization

> **Final Year Engineering Project**: AI-Driven Cloud Cost Optimization using Machine Learning in Microsoft Azure

## 📌 Overview

CloudOptima is a production-level system that:
- **Analyzes** cloud resource usage (CPU, Memory, Disk, Network)
- **Predicts** future cloud costs using Machine Learning
- **Detects** inefficient or idle resources via clustering
- **Identifies** cost anomalies using Isolation Forest
- **Recommends** optimization strategies (rightsizing, shutdown, scaling)

### Architecture
```
Azure Monitor → Data Collection → ML Models → Recommendation Engine → Dashboard
```

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Python, Flask, Pandas, NumPy, Scikit-learn |
| **Frontend** | React.js, TailwindCSS, Recharts, Lucide Icons |
| **ML Models** | Linear Regression, K-Means, Isolation Forest |
| **Dataset** | Synthetic 5,500+ records (Azure-realistic) |

## 🚀 Quick Start

### Prerequisites
- Python 3.9+
- Node.js 18+
- pip & npm

### 1. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python app.py
```
The backend will:
- Auto-generate the synthetic dataset (5,500 records)
- Auto-train all 3 ML models
- Start the Flask API on `http://localhost:5000`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## 📊 Features

### Machine Learning Models

#### (A) Cost Prediction — Linear Regression
- Input: CPU, Memory, Disk, Network, Uptime, Cost/hr
- Output: Predicted total cost
- Metric: R² Score (~90%+ accuracy)

#### (B) Efficiency Clustering — K-Means (k=4)
- Idle / Underutilized
- Over-Provisioned
- Optimal Usage
- High Usage

#### (C) Anomaly Detection — Isolation Forest
- Detects ~10% anomalous spending patterns
- Anomaly scoring for severity ranking

### Recommendation Engine
Combines rule-based logic + ML insights:
- 🔴 **Shutdown idle VMs** (CPU < 10%)
- 🟡 **Rightsize over-provisioned** VMs
- 🔵 **Switch to Reserved Instances** (high uptime)
- 🟢 **Move to cheaper regions**
- ⚡ **Enable auto-scaling** (high usage)
- ⚠️ **Investigate anomalies**

### Dashboard Features
- Real-time cost analytics
- Interactive charts (Area, Bar, Pie, Radar, Scatter)
- Cluster visualization
- Anomaly detection alerts
- Expandable recommendation cards
- Export reports (JSON)

## 📁 Project Structure

```
cloud-cost-optimization/
├── backend/
│   ├── app.py                  # Flask API server
│   ├── generate_dataset.py     # Synthetic data generator
│   ├── ml_models.py            # ML pipeline (3 models)
│   ├── recommendation_engine.py # Optimization engine
│   ├── requirements.txt
│   ├── data/
│   │   └── cloud_usage_data.csv
│   └── models/
│       ├── cost_predictor.pkl
│       ├── kmeans_model.pkl
│       ├── isolation_forest.pkl
│       └── metrics.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css           # Design system
│   │   ├── components/
│   │   │   └── Sidebar.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── DataUpload.jsx
│   │   │   ├── MLTraining.jsx
│   │   │   ├── Predictions.jsx
│   │   │   ├── Clusters.jsx
│   │   │   ├── Anomalies.jsx
│   │   │   ├── Recommendations.jsx
│   │   │   └── Reports.jsx
│   │   └── services/
│   │       └── api.js
│   └── package.json
└── README.md
```

## 📈 Dataset Details

5,500 synthetic records with:
- 12 Azure VM types (B1s → NC6)
- 10 Azure regions with cost multipliers
- 5 behavior patterns: Normal (50%), Idle (15%), Over-provisioned (15%), Spike (12%), Anomaly (8%)
- Realistic Azure pricing

## 🧪 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/generate-dataset` | POST | Generate synthetic data |
| `/api/upload` | POST | Upload CSV file |
| `/api/train` | POST | Train all ML models |
| `/api/predictions` | GET | Cost predictions |
| `/api/clusters` | GET | Cluster analysis |
| `/api/anomalies` | GET | Anomaly detection |
| `/api/recommendations` | GET | Optimization suggestions |
| `/api/dashboard` | GET | Dashboard data |
| `/api/predict` | POST | Predict single resource |
| `/api/export-report` | GET | Export full report |

## ✅ Key Highlights

- Runs **fully offline** — no Azure account needed
- **CSV-based simulation** for demo-friendly experience
- Clean, commented, production-level code
- Premium dark-themed UI with glassmorphism
- Animated transitions and micro-interactions
- Responsive design
- ML accuracy ~90%+ (R² Score)

---

*Built as a Final Year Engineering Project — 2026*
