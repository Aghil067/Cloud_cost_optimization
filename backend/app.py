"""
===================================================================
 Flask API Server for Cloud Cost Optimization
 Project: AI-Driven Cloud Cost Optimization using ML in Azure
===================================================================
 REST API endpoints for the React frontend.
 Handles CSV upload, ML training, predictions, and recommendations.
===================================================================
"""

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import pandas as pd
import numpy as np
import os
import json
import io
import traceback
from calendar import monthrange
from datetime import datetime

from ml_models import CloudCostMLPipeline, MODEL_DIR, DATA_DIR, FEATURE_COLUMNS
from recommendation_engine import generate_recommendations, generate_risk_assessment
from generate_dataset import generate_dataset
from pdf_report_generator import PDFReportGenerator

# ─── Flask App Setup ──────────────────────────────────────────────
app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Global pipeline instance
pipeline = CloudCostMLPipeline()
cached_results = {}

FILTERABLE_COLUMNS = ["region", "department", "vm_type", "behavior"]


def load_dataset():
    """Load the current dataset from disk."""
    csv_path = os.path.join(DATA_DIR, "cloud_usage_data.csv")
    if not os.path.exists(csv_path):
        return None, csv_path

    df = pd.read_csv(csv_path)
    if "timestamp" in df.columns:
        df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
    return df, csv_path


def apply_filters(df, args):
    """Apply query-string filters to the dataset."""
    filtered = df.copy()
    applied_filters = {}

    for column in FILTERABLE_COLUMNS:
        raw_value = args.get(column)
        if raw_value and raw_value != "all" and column in filtered.columns:
            filtered = filtered[filtered[column] == raw_value]
            applied_filters[column] = raw_value

    return filtered, applied_filters


def build_filter_options(df):
    """Return distinct values for supported dashboard filters."""
    options = {}
    for column in FILTERABLE_COLUMNS:
        if column in df.columns:
            values = (
                df[column]
                .dropna()
                .astype(str)
                .sort_values()
                .unique()
                .tolist()
            )
            options[column] = values
        else:
            options[column] = []

    return options


def calculate_budget_insights(df, monthly_budget):
    """Compute burn rate, projection, and alert state for the latest month."""
    if "timestamp" not in df.columns or df["timestamp"].isna().all():
        raise ValueError("Dataset does not contain valid timestamp data.")

    latest_timestamp = df["timestamp"].max()
    month_mask = (
        (df["timestamp"].dt.year == latest_timestamp.year) &
        (df["timestamp"].dt.month == latest_timestamp.month)
    )
    current_month_df = df.loc[month_mask].copy()

    if current_month_df.empty:
        raise ValueError("No records available for budget analysis.")

    current_month_df["date"] = current_month_df["timestamp"].dt.date.astype(str)
    daily_spend = (
        current_month_df.groupby("date")["total_cost"]
        .sum()
        .reset_index()
        .sort_values("date")
    )
    daily_spend.columns = ["date", "cost"]

    actual_spend = float(daily_spend["cost"].sum())
    days_elapsed = max(int(daily_spend["date"].nunique()), 1)
    days_in_month = monthrange(latest_timestamp.year, latest_timestamp.month)[1]
    days_remaining = max(days_in_month - days_elapsed, 0)
    average_daily_spend = actual_spend / days_elapsed
    projected_month_end = average_daily_spend * days_in_month
    utilization_pct = (actual_spend / monthly_budget * 100) if monthly_budget > 0 else 0
    projected_utilization_pct = (projected_month_end / monthly_budget * 100) if monthly_budget > 0 else 0
    remaining_budget = monthly_budget - actual_spend
    projected_overrun = projected_month_end - monthly_budget

    if projected_utilization_pct >= 100:
        status = "critical"
        status_message = "Projected to exceed budget this month."
    elif projected_utilization_pct >= 90:
        status = "warning"
        status_message = "Approaching budget limit if current burn rate continues."
    elif projected_utilization_pct >= 75:
        status = "watch"
        status_message = "Budget is healthy, but spending should be monitored."
    else:
        status = "healthy"
        status_message = "Spending is within a comfortable budget range."

    return {
        "month": latest_timestamp.strftime("%B %Y"),
        "monthly_budget": round(monthly_budget, 2),
        "actual_spend": round(actual_spend, 2),
        "remaining_budget": round(remaining_budget, 2),
        "average_daily_spend": round(average_daily_spend, 2),
        "projected_month_end": round(projected_month_end, 2),
        "days_elapsed": days_elapsed,
        "days_remaining": days_remaining,
        "days_in_month": days_in_month,
        "utilization_pct": round(utilization_pct, 1),
        "projected_utilization_pct": round(projected_utilization_pct, 1),
        "projected_overrun": round(projected_overrun, 2),
        "status": status,
        "status_message": status_message,
        "daily_spend": daily_spend.to_dict(orient="records"),
    }


# ─── Health Check ─────────────────────────────────────────────────
@app.route("/api/health", methods=["GET"])
def health_check():
    """Health check endpoint."""
    return jsonify({
        "status": "healthy",
        "service": "Cloud Cost Optimization API",
        "models_trained": os.path.exists(os.path.join(MODEL_DIR, "cost_predictor.pkl")),
    })


# ─── Generate Dataset ────────────────────────────────────────────
@app.route("/api/generate-dataset", methods=["POST"])
def api_generate_dataset():
    """Generate a fresh synthetic dataset with comprehensive statistics."""
    try:
        df = generate_dataset()
        
        # Calculate comprehensive statistics
        stats = {
            "total_cost": float(df["total_cost"].sum()),
            "avg_cost": float(df["total_cost"].mean()),
            "min_cost": float(df["total_cost"].min()),
            "max_cost": float(df["total_cost"].max()),
            "avg_cpu": round(float(df["cpu_usage"].mean()), 2),
            "avg_memory": round(float(df["memory_usage"].mean()), 2),
            "avg_disk": round(float(df["disk_usage"].mean()), 2),
            "unique_vms": int(df["vm_type"].nunique()),
            "unique_resources": int(df["resource_id"].nunique()),
            "regions": int(df["region"].nunique()),
            "departments": int(df["department"].nunique()),
        }
        
        # Behavior distribution
        behavior_dist = df["behavior"].value_counts().to_dict()
        stats["behavior_distribution"] = {k: int(v) for k, v in behavior_dist.items()}
        
        # Regional distribution
        region_dist = df["region"].value_counts().to_dict()
        stats["region_distribution"] = {k: int(v) for k, v in region_dist.items()}
        
        # Department distribution
        dept_dist = df["department"].value_counts().to_dict()
        stats["department_distribution"] = {k: int(v) for k, v in dept_dist.items()}
        
        # VM Type distribution
        vm_dist = df["vm_type"].value_counts().to_dict()
        stats["vm_distribution"] = {k: int(v) for k, v in vm_dist.items()}
        
        # Cost breakdown by behavior
        cost_by_behavior = df.groupby("behavior")["total_cost"].agg(["sum", "mean", "count"]).to_dict("index")
        stats["cost_by_behavior"] = {
            k: {"total": float(v["sum"]), "avg": round(float(v["mean"]), 2), "count": int(v["count"])}
            for k, v in cost_by_behavior.items()
        }
        
        return jsonify({
            "success": True,
            "message": f"Generated {len(df)} records",
            "rows": len(df),
            "columns": list(df.columns),
            "preview": df.head(20).to_dict(orient="records"),
            "stats": stats,
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Upload CSV ───────────────────────────────────────────────────
@app.route("/api/upload", methods=["POST"])
def upload_csv():
    """Upload a CSV file for analysis."""
    try:
        if "file" not in request.files:
            return jsonify({"success": False, "error": "No file uploaded"}), 400

        file = request.files["file"]
        if not file.filename.endswith(".csv"):
            return jsonify({"success": False, "error": "Only CSV files are supported"}), 400

        # Save uploaded file
        os.makedirs(DATA_DIR, exist_ok=True)
        filepath = os.path.join(DATA_DIR, "cloud_usage_data.csv")
        file.save(filepath)

        # Parse and validate
        df = pd.read_csv(filepath)
        required_cols = ["cpu_usage", "memory_usage", "disk_usage", "cost_per_hour", "total_cost"]
        missing = [c for c in required_cols if c not in df.columns]

        if missing:
            return jsonify({
                "success": False,
                "error": f"Missing required columns: {missing}"
            }), 400

        return jsonify({
            "success": True,
            "message": f"Uploaded {len(df)} records",
            "rows": len(df),
            "columns": list(df.columns),
            "preview": df.head(10).to_dict(orient="records"),
            "stats": {
                "total_cost": round(df["total_cost"].sum(), 2),
                "avg_cpu": round(df["cpu_usage"].mean(), 2),
                "avg_memory": round(df["memory_usage"].mean(), 2),
                "unique_vms": int(df["vm_type"].nunique()) if "vm_type" in df.columns else 0,
                "regions": int(df["region"].nunique()) if "region" in df.columns else 0,
            }
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Train Models ─────────────────────────────────────────────────
@app.route("/api/train", methods=["POST"])
def train_models():
    """Train all ML models on the uploaded dataset."""
    global cached_results
    try:
        csv_path = os.path.join(DATA_DIR, "cloud_usage_data.csv")
        if not os.path.exists(csv_path):
            return jsonify({
                "success": False,
                "error": "No dataset found. Upload CSV or generate dataset first."
            }), 400

        # Run full ML pipeline
        results = pipeline.run_full_pipeline(csv_path)
        cached_results = results

        return jsonify({
            "success": True,
            "message": "All models trained successfully",
            "metrics": results["metrics"],
            "regression": {
                "r2_score": results["metrics"]["regression"]["r2_score"],
                "accuracy": results["metrics"]["regression"]["accuracy_pct"],
                "mae": results["metrics"]["regression"]["mae"],
            },
            "clustering": {
                "n_clusters": results["metrics"]["clustering"]["n_clusters"],
                "distribution": results["metrics"]["clustering"]["cluster_distribution"],
            },
            "anomaly_detection": {
                "anomalies": results["metrics"]["anomaly_detection"]["anomalies_detected"],
                "percentage": results["metrics"]["anomaly_detection"]["anomaly_percentage"],
            }
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Get Predictions ─────────────────────────────────────────────
@app.route("/api/predictions", methods=["GET"])
def get_predictions():
    """Get cost predictions vs actual values."""
    try:
        if not cached_results or "regression" not in cached_results:
            return jsonify({
                "success": False,
                "error": "Models not trained yet. Call /api/train first."
            }), 400

        reg = cached_results["regression"]
        # Sample for visualization (limit to 200 points)
        n = min(200, len(reg["y_test"]))
        indices = np.random.choice(len(reg["y_test"]), n, replace=False)
        indices.sort()

        return jsonify({
            "success": True,
            "actual": [reg["y_test"][i] for i in indices],
            "predicted": [round(reg["y_pred"][i], 4) for i in indices],
            "metrics": reg["metrics"],
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Get Clusters ─────────────────────────────────────────────────
@app.route("/api/clusters", methods=["GET"])
def get_clusters():
    """Get cluster analysis results."""
    try:
        if not cached_results or "clustering" not in cached_results:
            return jsonify({
                "success": False,
                "error": "Models not trained yet."
            }), 400

        cluster = cached_results["clustering"]
        return jsonify({
            "success": True,
            "cluster_info": cluster["cluster_info"],
            "data": cluster["data"][:500],  # Limit for performance
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Get Anomalies ────────────────────────────────────────────────
@app.route("/api/anomalies", methods=["GET"])
def get_anomalies():
    """Get anomaly detection results."""
    try:
        if not cached_results or "anomaly_detection" not in cached_results:
            return jsonify({
                "success": False,
                "error": "Models not trained yet."
            }), 400

        anomaly = cached_results["anomaly_detection"]
        return jsonify({
            "success": True,
            "stats": anomaly["stats"],
            "top_anomalies": anomaly["top_anomalies"],
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Get Recommendations ─────────────────────────────────────────
@app.route("/api/recommendations", methods=["GET"])
def get_recommendations():
    """Get optimization recommendations."""
    try:
        csv_path = os.path.join(DATA_DIR, "cloud_usage_data.csv")
        if not os.path.exists(csv_path):
            return jsonify({"success": False, "error": "No dataset found."}), 400

        df = pd.read_csv(csv_path)

        cluster_data = cached_results.get("clustering")
        anomaly_data = cached_results.get("anomaly_detection")

        result = generate_recommendations(df, cluster_data, anomaly_data)

        return jsonify({
            "success": True,
            **result,
            "recommendations": result["recommendations"][:100],  # Top 100
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/filter-options", methods=["GET"])
def get_filter_options():
    """Return distinct values for dataset-driven filter controls."""
    try:
        df, _ = load_dataset()
        if df is None:
            return jsonify({"success": False, "error": "No dataset found."}), 400

        return jsonify({
            "success": True,
            "filters": build_filter_options(df),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Get Dashboard Summary ───────────────────────────────────────
@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    """Get comprehensive dashboard data."""
    try:
        df, _ = load_dataset()
        if df is None:
            return jsonify({"success": False, "error": "No dataset found."}), 400

        filtered_df, applied_filters = apply_filters(df, request.args)
        if filtered_df.empty:
            return jsonify({"success": False, "error": "No records match the selected filters."}), 400

        # Basic stats
        stats = {
            "total_resources": len(filtered_df),
            "total_cost": round(filtered_df["total_cost"].sum(), 2),
            "avg_cost": round(filtered_df["total_cost"].mean(), 4),
            "max_cost": round(filtered_df["total_cost"].max(), 4),
            "avg_cpu": round(filtered_df["cpu_usage"].mean(), 2),
            "avg_memory": round(filtered_df["memory_usage"].mean(), 2),
            "avg_disk": round(filtered_df["disk_usage"].mean(), 2),
            "unique_vm_types": int(filtered_df["vm_type"].nunique()) if "vm_type" in filtered_df.columns else 0,
            "unique_regions": int(filtered_df["region"].nunique()) if "region" in filtered_df.columns else 0,
        }

        # Cost by VM type
        cost_by_vm = filtered_df.groupby("vm_type")["total_cost"].agg(["sum", "mean", "count"]).reset_index()
        cost_by_vm.columns = ["vm_type", "total_cost", "avg_cost", "count"]
        cost_by_vm = cost_by_vm.sort_values("total_cost", ascending=False)

        # Cost by region
        cost_by_region = filtered_df.groupby("region")["total_cost"].agg(["sum", "mean", "count"]).reset_index()
        cost_by_region.columns = ["region", "total_cost", "avg_cost", "count"]
        cost_by_region = cost_by_region.sort_values("total_cost", ascending=False)

        # Usage distribution
        usage_dist = {
            "cpu": {
                "low": int((filtered_df["cpu_usage"] < 30).sum()),
                "medium": int(((filtered_df["cpu_usage"] >= 30) & (filtered_df["cpu_usage"] < 70)).sum()),
                "high": int((filtered_df["cpu_usage"] >= 70).sum()),
            },
            "memory": {
                "low": int((filtered_df["memory_usage"] < 30).sum()),
                "medium": int(((filtered_df["memory_usage"] >= 30) & (filtered_df["memory_usage"] < 70)).sum()),
                "high": int((filtered_df["memory_usage"] >= 70).sum()),
            }
        }

        # Cost by department
        cost_by_dept = {}
        if "department" in filtered_df.columns:
            dept_data = filtered_df.groupby("department")["total_cost"].agg(["sum", "mean", "count"]).reset_index()
            dept_data.columns = ["department", "total_cost", "avg_cost", "count"]
            cost_by_dept = dept_data.sort_values("total_cost", ascending=False).to_dict(orient="records")

        # Time series (daily cost)
        if "timestamp" in filtered_df.columns:
            timeline_df = filtered_df.copy()
            timeline_df["date"] = pd.to_datetime(timeline_df["timestamp"]).dt.date.astype(str)
            daily_cost = timeline_df.groupby("date")["total_cost"].sum().reset_index()
            daily_cost.columns = ["date", "cost"]
            daily_cost = daily_cost.sort_values("date").to_dict(orient="records")
        else:
            daily_cost = []

        # Models status
        models_status = {
            "trained": bool(cached_results),
            "regression": cached_results.get("metrics", {}).get("regression", {}),
            "clustering": cached_results.get("metrics", {}).get("clustering", {}),
            "anomaly_detection": cached_results.get("metrics", {}).get("anomaly_detection", {}),
        }

        return jsonify({
            "success": True,
            "stats": stats,
            "applied_filters": applied_filters,
            "available_filters": build_filter_options(df),
            "cost_by_vm": cost_by_vm.to_dict(orient="records"),
            "cost_by_region": cost_by_region.to_dict(orient="records"),
            "cost_by_department": cost_by_dept,
            "usage_distribution": usage_dist,
            "daily_cost": daily_cost,
            "models": models_status,
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Predict Single Resource Cost ─────────────────────────────────
@app.route("/api/budget-insights", methods=["GET"])
def get_budget_insights():
    """Return budget burn rate and projected overspend insight."""
    try:
        df, _ = load_dataset()
        if df is None:
            return jsonify({"success": False, "error": "No dataset found."}), 400

        filtered_df, applied_filters = apply_filters(df, request.args)
        if filtered_df.empty:
            return jsonify({"success": False, "error": "No records match the selected filters."}), 400

        monthly_budget = request.args.get("monthly_budget", type=float)
        if monthly_budget is None or monthly_budget <= 0:
            monthly_budget = max(float(filtered_df["total_cost"].sum()) * 1.15, 100.0)

        insights = calculate_budget_insights(filtered_df, monthly_budget)
        return jsonify({
            "success": True,
            "applied_filters": applied_filters,
            **insights,
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predict", methods=["POST"])
def predict_single():
    """Predict cost for a single resource configuration."""
    try:
        data = request.json
        if not data:
            return jsonify({"success": False, "error": "No data provided"}), 400

        predicted_cost = pipeline.predict_cost(data)

        return jsonify({
            "success": True,
            "predicted_cost": predicted_cost,
            "input": data,
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Export Report ────────────────────────────────────────────────
@app.route("/api/simulate-scenario", methods=["POST"])
def simulate_scenario():
    """Model the impact of what-if cost optimization changes."""
    try:
        data = request.json or {}
        baseline = data.get("baseline", {})
        adjustments = data.get("adjustments", {})

        if not baseline:
            return jsonify({"success": False, "error": "Baseline resource data is required."}), 400

        current_prediction = pipeline.predict_cost(baseline)

        optimized = baseline.copy()
        cpu_reduction_pct = max(min(float(adjustments.get("cpu_reduction_pct", 0)), 100), 0)
        memory_reduction_pct = max(min(float(adjustments.get("memory_reduction_pct", 0)), 100), 0)
        disk_reduction_pct = max(min(float(adjustments.get("disk_reduction_pct", 0)), 100), 0)
        schedule_hours_reduced = max(float(adjustments.get("schedule_hours_reduced", 0)), 0)
        commitment_discount_pct = max(min(float(adjustments.get("commitment_discount_pct", 0)), 100), 0)
        cheaper_region_discount_pct = max(min(float(adjustments.get("cheaper_region_discount_pct", 0)), 100), 0)

        optimized["cpu_usage"] = round(float(baseline.get("cpu_usage", 0)) * (1 - cpu_reduction_pct / 100), 4)
        optimized["memory_usage"] = round(float(baseline.get("memory_usage", 0)) * (1 - memory_reduction_pct / 100), 4)
        optimized["disk_usage"] = round(float(baseline.get("disk_usage", 0)) * (1 - disk_reduction_pct / 100), 4)
        optimized["uptime_hours"] = round(max(float(baseline.get("uptime_hours", 0)) - schedule_hours_reduced, 0), 4)

        combined_discount = 1 - ((1 - commitment_discount_pct / 100) * (1 - cheaper_region_discount_pct / 100))
        optimized["cost_per_hour"] = round(
            max(float(baseline.get("cost_per_hour", 0)) * (1 - combined_discount), 0),
            4,
        )

        optimized_prediction = pipeline.predict_cost(optimized)
        daily_savings = round(max(current_prediction - optimized_prediction, 0), 4)
        monthly_savings = round(daily_savings * 30, 2)
        annual_savings = round(daily_savings * 365, 2)
        savings_pct = round((daily_savings / current_prediction * 100), 1) if current_prediction > 0 else 0

        scenario_summary = []
        if cpu_reduction_pct:
            scenario_summary.append(f"Rightsize CPU by {cpu_reduction_pct:.0f}%")
        if memory_reduction_pct:
            scenario_summary.append(f"Rightsize memory by {memory_reduction_pct:.0f}%")
        if disk_reduction_pct:
            scenario_summary.append(f"Trim disk by {disk_reduction_pct:.0f}%")
        if schedule_hours_reduced:
            scenario_summary.append(f"Schedule down-time for {schedule_hours_reduced:.1f} hours/day")
        if commitment_discount_pct:
            scenario_summary.append(f"Apply {commitment_discount_pct:.0f}% commitment discount")
        if cheaper_region_discount_pct:
            scenario_summary.append(f"Assume {cheaper_region_discount_pct:.0f}% cheaper region pricing")

        return jsonify({
            "success": True,
            "baseline_prediction": current_prediction,
            "optimized_prediction": optimized_prediction,
            "daily_savings": daily_savings,
            "monthly_savings": monthly_savings,
            "annual_savings": annual_savings,
            "savings_pct": savings_pct,
            "baseline": baseline,
            "optimized": optimized,
            "scenario_summary": scenario_summary,
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/export-report", methods=["GET"])
def export_report():
    """Generate comprehensive JSON report data that client can render as PDF."""
    try:
        csv_path = os.path.join(DATA_DIR, "cloud_usage_data.csv")
        if not os.path.exists(csv_path):
            return jsonify({"success": False, "error": "No dataset found."}), 400

        df = pd.read_csv(csv_path)
        if "timestamp" in df.columns:
            df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
        
        # Get analysis results
        cluster_data = cached_results.get("clustering")
        anomaly_data = cached_results.get("anomaly_detection")
        recs = generate_recommendations(df, cluster_data, anomaly_data)
        
        # Prepare comprehensive report data
        summary = recs["summary"]
        
        # Cost breakdown by behavior
        behavior_breakdown = {}
        for behavior in df["behavior"].unique() if "behavior" in df.columns else []:
            behavior_df = df[df["behavior"] == behavior]
            behavior_breakdown[behavior] = {
                "count": int(len(behavior_df)),
                "total_cost": float(behavior_df["total_cost"].sum()),
                "avg_cost": float(behavior_df["total_cost"].mean()),
                "savings_potential": float(behavior_df["total_cost"].sum() * (0.3 if behavior == "idle" else 0.15)),
            }
        
        # Top recommendations with ROI
        recommendations_for_report = []
        for rec in recs.get("recommendations", [])[:20]:
            for action in rec.get("recommendations", []):
                roi_months = action.get('roi_months')
                recommendations_for_report.append({
                    "resource_id": rec["resource_id"],
                    "vm_type": rec["vm_type"],
                    "action": action.get("action", ""),
                    "reason": action.get("reason", ""),
                    "estimated_monthly_savings": float(action.get("estimated_savings", 0)),
                    "annual_savings": float(action.get("estimated_savings", 0) * 12),
                    "confidence_score": float(action.get("confidence_score", 0.8)),
                    "roi_payback_months": roi_months,
                    "implementation_effort": action.get("implementation_effort", "Unknown"),
                    "risk_level": action.get("risk_level", "Unknown"),
                    "priority": action.get("priority", "medium"),
                })
        
        # Key findings
        key_findings = [
            f"Identified {recs.get('resources_with_recommendations', 0)} resources with optimization opportunities",
            f"Potential monthly savings: ${summary.get('total_potential_savings', 0):,.2f} ({summary.get('savings_percentage', 0):.1f}%)",
            f"Potential annual savings: ${summary.get('total_potential_savings', 0) * 12:,.2f}",
            f"Top cost driver: {df.groupby('vm_type')['total_cost'].sum().idxmax() if len(df) > 0 else 'N/A'}",
            f"Regional distribution: {df['region'].nunique()} regions across {df['department'].nunique()} departments",
        ]
        
        if anomaly_data and 'num_anomalies' in anomaly_data:
            key_findings.append(f"Anomalies detected in {anomaly_data.get('num_anomalies', 0)} resources requiring investigation")
        
        report = {
            "title": "Cloud Cost Optimization Analysis Report",
            "generated_at": datetime.now().isoformat(),
            "dataset": {
                "total_resources": len(df),
                "total_cost": float(df["total_cost"].sum()),
                "avg_cost_per_resource": float(df["total_cost"].mean()),
                "total_vm_types": df["vm_type"].nunique() if "vm_type" in df.columns else 0,
                "total_regions": df["region"].nunique() if "region" in df.columns else 0,
                "total_departments": df["department"].nunique() if "department" in df.columns else 0,
            },
            "summary": {
                "current_monthly_cost": float(summary.get("total_current_cost", 0)),
                "optimized_monthly_cost": float(summary.get("optimized_cost", 0)),
                "monthly_savings": float(summary.get("total_potential_savings", 0)),
                "annual_savings": float(summary.get("total_potential_savings", 0) * 12),
                "savings_percentage": float(summary.get("savings_percentage", 0)),
            },
            "behavior_breakdown": behavior_breakdown,
            "cost_by_type": summary.get("savings_by_type", {}),
            "recommendations": recommendations_for_report,
            "key_findings": key_findings,
            "methodology": {
                "data_analysis": "Comprehensive examination of cloud resource utilization patterns",
                "ml_clustering": "K-means clustering identifies resource groups with similarutilization patterns",
                "anomaly_detection": "Isolation Forest detects unusual resource behaviors and cost spikes",
                "cost_prediction": "Random Forest models predict future costs and identify high-spend resources",
                "recommendations": "Rule-based system generates specific, actionable recommendations with ROI",
            },
            "risk_assessment": [
                {
                    "factor": "Service Disruption",
                    "impact": "High",
                    "mitigation": "Schedule during maintenance windows; implement gradual rollout"
                },
                {
                    "factor": "Performance Degradation",
                    "impact": "Medium",
                    "mitigation": "Conduct load testing; monitor metrics closely"
                },
                {
                    "factor": "Vendor Lock-in",
                    "impact": "Low",
                    "mitigation": "Review long-term contracts; maintain flexibility"
                },
            ],
        }
        
        return jsonify({"success": True, "report": report})
    
    except Exception as e:
        print(f"Export error: {traceback.format_exc()}")
        return jsonify({"success": False, "error": str(e)}), 500


# ─── Main ─────────────────────────────────────────────────────────
if __name__ == "__main__":
    # Auto-generate dataset if not exists
    csv_path = os.path.join(DATA_DIR, "cloud_usage_data.csv")
    if not os.path.exists(csv_path):
        print("Dashboard: Generating initial dataset...")
        generate_dataset()

    # Auto-train models
    if os.path.exists(csv_path):
        print("ML Pipeline: Training ML models...")
        try:
            cached_results = pipeline.run_full_pipeline(csv_path)
        except Exception as e:
            print(f"Warning: Model training failed: {e}")

    print("\nAPI Server: Starting Flask API on http://localhost:5000")
    app.run(debug=True, port=5000, host="0.0.0.0")
