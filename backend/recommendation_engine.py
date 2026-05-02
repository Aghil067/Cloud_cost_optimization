"""
===================================================================
 Recommendation Engine for Cloud Cost Optimization
 Project: AI-Driven Cloud Cost Optimization using ML in Azure
===================================================================
 Combines rule-based logic with ML insights to generate
 actionable cost optimization recommendations.
===================================================================
"""

import pandas as pd
import numpy as np

# ─── VM Downgrade Mapping ─────────────────────────────────────────
VM_DOWNGRADE_MAP = {
    "Standard_D8s_v3": "Standard_D4s_v3",
    "Standard_D4s_v3": "Standard_D2s_v3",
    "Standard_D2s_v3": "Standard_B2ms",
    "Standard_E4s_v3": "Standard_E2s_v3",
    "Standard_E2s_v3": "Standard_B2s",
    "Standard_B2ms":   "Standard_B2s",
    "Standard_B2s":    "Standard_B1s",
    "Standard_F4s_v2": "Standard_F2s_v2",
    "Standard_F2s_v2": "Standard_B2s",
    "Standard_NC6":    "Standard_D4s_v3",
    "Standard_NV6":    "Standard_D4s_v3",
}

# VM cost reference for savings estimation
VM_COSTS = {
    "Standard_B1s":    0.0104,
    "Standard_B2s":    0.0416,
    "Standard_B2ms":   0.0832,
    "Standard_D2s_v3": 0.096,
    "Standard_D4s_v3": 0.192,
    "Standard_D8s_v3": 0.384,
    "Standard_E2s_v3": 0.126,
    "Standard_E4s_v3": 0.252,
    "Standard_F2s_v2": 0.085,
    "Standard_F4s_v2": 0.169,
    "Standard_NC6":    0.90,
    "Standard_NV6":    1.14,
}

# Cheaper region alternatives
CHEAPER_REGIONS = {
    "East Asia":      "Southeast Asia",
    "West Europe":    "North Europe",
    "Australia East": "Southeast Asia",
    "UK South":       "North Europe",
    "West US":        "Central US",
}


def generate_recommendations(df, cluster_results=None, anomaly_results=None):
    """
    Generate cost optimization recommendations for each resource.
    
    Combines:
     - Rule-based checks (thresholds)
     - ML cluster assignments
     - Anomaly detection results
    
    Returns list of recommendation objects with estimated savings.
    """
    recommendations = []
    total_potential_savings = 0.0

    # Merge cluster and anomaly data if available
    if cluster_results and "data" in cluster_results:
        cluster_df = pd.DataFrame(cluster_results["data"])
        if "cluster_label" in cluster_df.columns:
            cluster_map = dict(zip(cluster_df["resource_id"], cluster_df["cluster_label"]))
        else:
            cluster_map = {}
    else:
        cluster_map = {}

    if anomaly_results and "anomaly_flags" in anomaly_results:
        anomaly_flags = anomaly_results["anomaly_flags"]
    else:
        anomaly_flags = [0] * len(df)

    for idx, row in df.iterrows():
        resource_recs = []
        resource_savings = 0.0
        severity = "low"
        cluster_label = cluster_map.get(row["resource_id"], "unknown")
        is_anomaly = anomaly_flags[idx] if idx < len(anomaly_flags) else 0

        # ── Rule 1: Idle VM Detection ──────────────────────────
        if row["cpu_usage"] < 10 and row["memory_usage"] < 20:
            savings = row["total_cost"] * 0.9  # 90% savings by shutting down
            resource_recs.append({
                "type": "shutdown",
                "action": "Shutdown Idle VM",
                "reason": f"CPU usage is only {row['cpu_usage']:.1f}% and memory at {row['memory_usage']:.1f}%. "
                          f"This VM is idle and wasting resources.",
                "estimated_savings": round(savings, 4),
                "priority": "critical",
                "icon": "power-off"
            })
            resource_savings += savings
            severity = "critical"

        # ── Rule 2: Over-provisioned VM ────────────────────────
        elif row["cpu_usage"] < 30 and row["cost_per_hour"] > 0.1:
            target_vm = VM_DOWNGRADE_MAP.get(row["vm_type"])
            if target_vm:
                current_cost = VM_COSTS.get(row["vm_type"], row["cost_per_hour"])
                target_cost = VM_COSTS.get(target_vm, current_cost * 0.5)
                savings = (current_cost - target_cost) * row["uptime_hours"]
                resource_recs.append({
                    "type": "rightsize",
                    "action": f"Resize VM: {row['vm_type']} → {target_vm}",
                    "reason": f"CPU usage ({row['cpu_usage']:.1f}%) doesn't justify {row['vm_type']}. "
                              f"Downsizing to {target_vm} will reduce costs significantly.",
                    "estimated_savings": round(savings, 4),
                    "priority": "high",
                    "icon": "resize"
                })
                resource_savings += savings
                severity = "high"

        # ── Rule 3: Reserved Instance Opportunity ──────────────
        if row["uptime_hours"] > 20 and row["cpu_usage"] > 40:
            savings = row["total_cost"] * 0.35  # ~35% savings with RI
            resource_recs.append({
                "type": "reserved_instance",
                "action": "Switch to Reserved Instance",
                "reason": f"High uptime ({row['uptime_hours']:.1f}h) with consistent usage ({row['cpu_usage']:.1f}% CPU). "
                          f"A 1-year reserved instance can save ~35%.",
                "estimated_savings": round(savings, 4),
                "priority": "medium",
                "icon": "calendar"
            })
            resource_savings += savings

        # ── Rule 4: Region Optimization ────────────────────────
        if row["region"] in CHEAPER_REGIONS:
            cheaper_region = CHEAPER_REGIONS[row["region"]]
            savings = row["total_cost"] * 0.08  # ~8% regional savings
            resource_recs.append({
                "type": "region_move",
                "action": f"Move to cheaper region: {row['region']} → {cheaper_region}",
                "reason": f"Resources in {row['region']} cost more. Moving to {cheaper_region} "
                          f"can reduce costs by ~8%.",
                "estimated_savings": round(savings, 4),
                "priority": "low",
                "icon": "globe"
            })
            resource_savings += savings

        # ── Rule 5: High disk usage alert ──────────────────────
        if row["disk_usage"] > 85:
            resource_recs.append({
                "type": "disk_alert",
                "action": "Clean up or expand disk storage",
                "reason": f"Disk usage is at {row['disk_usage']:.1f}%. Consider archiving old data "
                          f"or expanding storage to prevent performance issues.",
                "estimated_savings": 0,
                "priority": "medium",
                "icon": "disk"
            })

        # ── Rule 6: Auto-scaling recommendation ───────────────
        if row["cpu_usage"] > 80 and row["memory_usage"] > 75:
            resource_recs.append({
                "type": "autoscale",
                "action": "Enable Auto-scaling",
                "reason": f"Consistently high CPU ({row['cpu_usage']:.1f}%) and memory ({row['memory_usage']:.1f}%). "
                          f"Auto-scaling can handle demand spikes more efficiently.",
                "estimated_savings": round(row["total_cost"] * 0.15, 4),
                "priority": "medium",
                "icon": "scale"
            })
            resource_savings += row["total_cost"] * 0.15

        # ── Rule 7: Anomaly alert ─────────────────────────────
        if is_anomaly:
            resource_recs.append({
                "type": "anomaly",
                "action": "Investigate cost anomaly",
                "reason": f"Unusual spending pattern detected. The cost of ${row['total_cost']:.2f} "
                          f"deviates from expected patterns for this VM type.",
                "estimated_savings": round(row["total_cost"] * 0.2, 4),
                "priority": "high",
                "icon": "warning"
            })
            resource_savings += row["total_cost"] * 0.2
            if severity != "critical":
                severity = "high"

        # ── Build recommendation entry ─────────────────────────
        if resource_recs:
            total_potential_savings += resource_savings
            
            # Add confidence scores and enhanced metadata
            for rec in resource_recs:
                rec['confidence_score'] = calculate_confidence_score(rec['type'], row)
                rec['roi_months'] = calculate_roi_payback(rec['estimated_savings'], row['total_cost'])
                rec['implementation_effort'] = estimate_implementation_effort(rec['type'])
                rec['risk_level'] = estimate_risk_level(rec['type'], row)
            
            recommendations.append({
                "resource_id": row["resource_id"],
                "vm_type": row["vm_type"],
                "region": row["region"],
                "department": row.get("department", "Unknown"),
                "current_cost": round(row["total_cost"], 4),
                "cpu_usage": round(row["cpu_usage"], 2),
                "memory_usage": round(row["memory_usage"], 2),
                "disk_usage": round(row["disk_usage"], 2),
                "cluster_label": cluster_label,
                "is_anomaly": bool(is_anomaly),
                "severity": severity,
                "recommendations": resource_recs,
                "total_savings": round(resource_savings, 4),
            })

    # Sort by potential savings (highest first)
    recommendations.sort(key=lambda x: x["total_savings"], reverse=True)

    # Generate summary
    summary = _generate_summary(recommendations, total_potential_savings, df)

    return {
        "recommendations": recommendations,
        "summary": summary,
        "total_potential_savings": round(total_potential_savings, 2),
        "resources_with_recommendations": len(recommendations),
        "total_resources": len(df),
    }


def _generate_summary(recommendations, total_savings, df):
    """Generate an executive summary of optimization opportunities."""

    # Count by type
    type_counts = {}
    type_savings = {}
    severity_counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}

    for rec in recommendations:
        severity_counts[rec["severity"]] = severity_counts.get(rec["severity"], 0) + 1
        for r in rec["recommendations"]:
            rtype = r["type"]
            type_counts[rtype] = type_counts.get(rtype, 0) + 1
            type_savings[rtype] = type_savings.get(rtype, 0) + r["estimated_savings"]

    total_current_cost = round(df["total_cost"].sum(), 2)
    savings_pct = round((total_savings / total_current_cost * 100) if total_current_cost > 0 else 0, 1)

    return {
        "total_current_cost": total_current_cost,
        "total_potential_savings": round(total_savings, 2),
        "savings_percentage": savings_pct,
        "optimized_cost": round(total_current_cost - total_savings, 2),
        "recommendation_types": type_counts,
        "savings_by_type": {k: round(v, 2) for k, v in type_savings.items()},
        "severity_distribution": severity_counts,
        "top_action": max(type_savings, key=type_savings.get) if type_savings else "none",
    }


# ─── Unique Enhancement Functions ─────────────────────────────────
def calculate_confidence_score(rec_type, resource_row):
    """
    Calculate confidence score for a recommendation (0.0 to 1.0).
    Based on data quality and recommendation certainty.
    """
    base_confidence = 0.75
    
    # Adjust based on recommendation type
    type_adjustments = {
        "shutdown": 0.95,           # Very high confidence for idle detection
        "rightsize": 0.85,          # High confidence for downsizing
        "reserved_instance": 0.80,  # Good confidence with consistent usage
        "region_move": 0.70,        # Moderate risk due to migration
        "disk_alert": 0.75,         # Based on utilization
        "autoscale": 0.80,          # High confidence for consistent high usage
        "anomaly": 0.65,            # Lower confidence due to unpredictability
    }
    
    confidence = type_adjustments.get(rec_type, base_confidence)
    
    # Boost confidence if metrics are clear
    if resource_row.get('cpu_usage', 50) < 5 or resource_row.get('cpu_usage', 50) > 90:
        confidence = min(1.0, confidence + 0.05)
    
    return round(confidence, 2)


def calculate_roi_payback(monthly_savings, current_monthly_cost):
    """
    Calculate payback period in months for implementing the recommendation.
    Considers implementation costs (~$500-2000 depending on complexity).
    """
    if monthly_savings <= 0:
        return None
    
    # Estimate implementation cost based on savings magnitude
    if monthly_savings < 50:
        impl_cost = 200
    elif monthly_savings < 200:
        impl_cost = 500
    elif monthly_savings < 1000:
        impl_cost = 1500
    else:
        impl_cost = 2500
    
    payback_months = impl_cost / monthly_savings if monthly_savings > 0 else 999
    return round(min(payback_months, 24), 1)  # Cap at 24 months


def estimate_implementation_effort(rec_type):
    """Estimate effort level to implement recommendation."""
    effort_map = {
        "shutdown": "1 hour",
        "rightsize": "2-4 hours",
        "reserved_instance": "30 minutes",
        "region_move": "4-8 hours",
        "disk_alert": "1-2 hours",
        "autoscale": "2-3 hours",
        "anomaly": "1-2 hours",
    }
    return effort_map.get(rec_type, "Unknown")


def estimate_risk_level(rec_type, resource_row):
    """Estimate implementation risk level."""
    risk_map = {
        "shutdown": "High - Service downtime",  # Needs careful planning
        "rightsize": "Medium - Performance testing needed",
        "reserved_instance": "Low - No downtime",
        "region_move": "High - Complex migration",
        "disk_alert": "Low - Maintenance task",
        "autoscale": "Low - Automatic scaling",
        "anomaly": "Medium - Requires investigation",
    }
    return risk_map.get(rec_type, "Unknown")


def calculate_annual_impact(monthly_savings):
    """Calculate annual financial impact."""
    return round(monthly_savings * 12, 2)


def generate_risk_assessment():
    """Generate risk assessment matrix for recommendations."""
    return {
        "implementation_risks": [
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
            {
                "factor": "Data Residency",
                "impact": "Medium",
                "mitigation": "Verify compliance requirements for regional moves"
            },
        ]
    }

