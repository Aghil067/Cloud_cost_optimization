"""
===================================================================
 Machine Learning Models for Cloud Cost Optimization
 Project: AI-Driven Cloud Cost Optimization using ML in Azure
===================================================================
 Implements:
  (A) Linear Regression  — Cost Prediction
  (B) K-Means Clustering — Inefficiency Detection
  (C) Isolation Forest   — Anomaly Detection
===================================================================
"""

import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib
import os
import json

# ─── Constants ────────────────────────────────────────────────────
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
DATA_DIR = os.path.join(os.path.dirname(__file__), "data")

FEATURE_COLUMNS = [
    "cpu_usage", "memory_usage", "disk_usage",
    "network_in", "network_out", "uptime_hours",
    "cost_per_hour"
]

CLUSTER_LABELS = {
    "idle": "Idle / Underutilized",
    "overprovisioned": "Over-Provisioned",
    "optimal": "Optimal Usage",
    "high_usage": "High Usage"
}


class CloudCostMLPipeline:
    """
    End-to-end ML pipeline for cloud cost optimization.
    Combines cost prediction, clustering, and anomaly detection.
    """

    def __init__(self):
        os.makedirs(MODEL_DIR, exist_ok=True)
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.regression_model = None
        self.kmeans_model = None
        self.isolation_forest = None
        self.metrics = {}

    # ─── Data Preprocessing ───────────────────────────────────
    def preprocess(self, df):
        """Clean and prepare data for ML models."""
        df = df.copy()

        # Encode categorical columns
        for col in ["vm_type", "region"]:
            if col in df.columns:
                le = LabelEncoder()
                df[f"{col}_encoded"] = le.fit_transform(df[col])
                self.label_encoders[col] = le

        # Handle missing values
        df = df.fillna(df.median(numeric_only=True))

        return df

    # ─── (A) Cost Prediction — Linear Regression ─────────────
    def train_cost_predictor(self, df):
        """
        Train a Linear Regression model to predict total_cost
        based on usage metrics.
        """
        print("\n[Predictor] Training Cost Prediction Model (Linear Regression)...")

        df = self.preprocess(df)

        features = FEATURE_COLUMNS
        X = df[features].values
        y = df["total_cost"].values

        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        # Scale features
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)

        # Train model
        self.regression_model = LinearRegression()
        self.regression_model.fit(X_train_scaled, y_train)

        # Evaluate
        y_pred = self.regression_model.predict(X_test_scaled)
        mae = mean_absolute_error(y_test, y_pred)
        rmse = np.sqrt(mean_squared_error(y_test, y_pred))
        r2 = r2_score(y_test, y_pred)

        self.metrics["regression"] = {
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
            "r2_score": round(r2, 4),
            "accuracy_pct": round(r2 * 100, 2),
            "samples_train": len(X_train),
            "samples_test": len(X_test),
        }

        # Save models
        joblib.dump(self.regression_model, os.path.join(MODEL_DIR, "cost_predictor.pkl"))
        joblib.dump(self.scaler, os.path.join(MODEL_DIR, "scaler.pkl"))

        print(f"  [OK] R2 Score: {r2:.4f} ({r2*100:.1f}% accuracy)")
        print(f"  [Loss] MAE: ${mae:.4f} | RMSE: ${rmse:.4f}")

        return {
            "y_test": y_test.tolist(),
            "y_pred": y_pred.tolist(),
            "metrics": self.metrics["regression"]
        }

    def predict_cost(self, features_dict):
        """Predict cost for a single resource."""
        if self.regression_model is None:
            self.regression_model = joblib.load(os.path.join(MODEL_DIR, "cost_predictor.pkl"))
            self.scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.pkl"))

        feature_values = [features_dict.get(col, 0) for col in FEATURE_COLUMNS]
        X = np.array(feature_values).reshape(1, -1)
        X_scaled = self.scaler.transform(X)
        prediction = self.regression_model.predict(X_scaled)[0]
        return round(max(prediction, 0), 4)

    # ─── (B) Inefficiency Detection — K-Means Clustering ─────
    def train_cluster_model(self, df):
        """
        Use K-Means to segment resources into efficiency clusters:
         - Idle / Underutilized
         - Over-Provisioned
         - Optimal Usage
         - High Usage
        """
        print("\n[Clustering] Training Cluster Model (K-Means)...")

        df = self.preprocess(df)

        cluster_features = ["cpu_usage", "memory_usage", "disk_usage", "cost_per_hour"]
        X = df[cluster_features].values

        # Scale
        cluster_scaler = StandardScaler()
        X_scaled = cluster_scaler.fit_transform(X)

        # K-Means with 4 clusters
        self.kmeans_model = KMeans(n_clusters=4, random_state=42, n_init=10)
        clusters = self.kmeans_model.fit_predict(X_scaled)

        # Assign semantic labels based on cluster centroids
        centroids = self.kmeans_model.cluster_centers_
        # Inverse transform to get original scale
        centroids_orig = cluster_scaler.inverse_transform(centroids)

        # Label clusters by average CPU usage and cost
        cluster_info = []
        for i in range(4):
            cluster_info.append({
                "cluster_id": i,
                "avg_cpu": centroids_orig[i][0],
                "avg_memory": centroids_orig[i][1],
                "avg_disk": centroids_orig[i][2],
                "avg_cost": centroids_orig[i][3],
                "count": int(np.sum(clusters == i))
            })

        # Sort by CPU usage to assign labels
        cluster_info.sort(key=lambda x: x["avg_cpu"])
        label_map = {}
        semantic_labels = ["idle", "overprovisioned", "optimal", "high_usage"]
        for idx, info in enumerate(cluster_info):
            label_map[info["cluster_id"]] = semantic_labels[idx]
            info["label"] = semantic_labels[idx]
            info["label_display"] = CLUSTER_LABELS[semantic_labels[idx]]

        # Add cluster labels to dataframe
        df["cluster"] = clusters
        df["cluster_label"] = df["cluster"].map(label_map)

        # Save
        joblib.dump(self.kmeans_model, os.path.join(MODEL_DIR, "kmeans_model.pkl"))
        joblib.dump(cluster_scaler, os.path.join(MODEL_DIR, "cluster_scaler.pkl"))
        joblib.dump(label_map, os.path.join(MODEL_DIR, "cluster_label_map.pkl"))

        self.metrics["clustering"] = {
            "n_clusters": 4,
            "inertia": round(self.kmeans_model.inertia_, 2),
            "cluster_distribution": cluster_info
        }

        for info in cluster_info:
            print(f"  [Stats] {info['label_display']}: {info['count']} resources "
                  f"(avg CPU: {info['avg_cpu']:.1f}%, avg cost: ${info['avg_cost']:.4f}/hr)")

        return {
            "clusters": clusters.tolist(),
            "cluster_info": cluster_info,
            "data": df[["resource_id", "vm_type", "cpu_usage", "memory_usage",
                        "disk_usage", "cost_per_hour", "total_cost",
                        "cluster", "cluster_label"]].to_dict(orient="records")
        }

    # ─── (C) Anomaly Detection — Isolation Forest ────────────
    def train_anomaly_detector(self, df):
        """
        Use Isolation Forest to detect cost anomalies.
        Returns anomaly scores and flags unusual spending.
        """
        print("\n[Anomaly] Training Anomaly Detector (Isolation Forest)...")

        df = self.preprocess(df)

        anomaly_features = ["cpu_usage", "memory_usage", "total_cost", "uptime_hours"]
        X = df[anomaly_features].values

        # Scale
        anomaly_scaler = StandardScaler()
        X_scaled = anomaly_scaler.fit_transform(X)

        # Train Isolation Forest
        self.isolation_forest = IsolationForest(
            contamination=0.1,  # Expect ~10% anomalies
            random_state=42,
            n_estimators=100
        )
        predictions = self.isolation_forest.fit_predict(X_scaled)
        scores = self.isolation_forest.decision_function(X_scaled)

        # -1 = anomaly, 1 = normal
        df["is_anomaly"] = (predictions == -1).astype(int)
        df["anomaly_score"] = scores

        n_anomalies = int(df["is_anomaly"].sum())
        anomaly_pct = round(n_anomalies / len(df) * 100, 1)

        # Get top anomalies
        anomalies = df[df["is_anomaly"] == 1].nsmallest(20, "anomaly_score")
        top_anomalies = anomalies[["resource_id", "vm_type", "cpu_usage",
                                    "memory_usage", "total_cost", "anomaly_score",
                                    "region"]].to_dict(orient="records")

        # Save
        joblib.dump(self.isolation_forest, os.path.join(MODEL_DIR, "isolation_forest.pkl"))
        joblib.dump(anomaly_scaler, os.path.join(MODEL_DIR, "anomaly_scaler.pkl"))

        self.metrics["anomaly_detection"] = {
            "total_records": len(df),
            "anomalies_detected": n_anomalies,
            "anomaly_percentage": anomaly_pct,
            "top_anomalies": top_anomalies
        }

        print(f"  [Warning] Anomalies detected: {n_anomalies} ({anomaly_pct}%)")

        return {
            "anomaly_flags": df["is_anomaly"].tolist(),
            "anomaly_scores": df["anomaly_score"].tolist(),
            "top_anomalies": top_anomalies,
            "stats": {
                "total": len(df),
                "anomalies": n_anomalies,
                "percentage": anomaly_pct
            }
        }

    # ─── Full Pipeline ────────────────────────────────────────
    def run_full_pipeline(self, csv_path):
        """
        Run complete ML pipeline:
         1. Load data
         2. Train cost predictor
         3. Train cluster model
         4. Train anomaly detector
        Returns comprehensive results.
        """
        print("=" * 60)
        print("Pipeline: Cloud Cost Optimization ML Pipeline")
        print("=" * 60)

        # Load data
        df = pd.read_csv(csv_path)
        print(f"\n[File] Loaded {len(df)} records from {csv_path}")

        # Train all models
        regression_results = self.train_cost_predictor(df)
        cluster_results = self.train_cluster_model(df)
        anomaly_results = self.train_anomaly_detector(df)

        # Save metrics
        metrics_path = os.path.join(MODEL_DIR, "metrics.json")
        with open(metrics_path, "w") as f:
            json.dump(self.metrics, f, indent=2, default=str)

        print("\n" + "=" * 60)
        print("Done: Pipeline Complete! All models trained and saved.")
        print("=" * 60)

        return {
            "regression": regression_results,
            "clustering": cluster_results,
            "anomaly_detection": anomaly_results,
            "metrics": self.metrics
        }


if __name__ == "__main__":
    pipeline = CloudCostMLPipeline()
    csv_path = os.path.join(DATA_DIR, "cloud_usage_data.csv")

    if not os.path.exists(csv_path):
        print("[Error] Dataset not found. Run generate_dataset.py first!")
    else:
        results = pipeline.run_full_pipeline(csv_path)
        print(f"\n[Metrics] Regression R2: {results['metrics']['regression']['r2_score']}")
        print(f"[Metrics] Clusters: {results['metrics']['clustering']['n_clusters']}")
        print(f"[Metrics] Anomalies: {results['metrics']['anomaly_detection']['anomalies_detected']}")
