"""
===================================================================
 Synthetic Cloud Resource Usage Dataset Generator
 Project: AI-Driven Cloud Cost Optimization using ML in Azure
===================================================================
 Generates 5000+ realistic cloud resource usage records with
 Azure-style VM types, pricing, anomalies, and idle resources.
===================================================================
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import os

# Seed for reproducibility
np.random.seed(42)

# ─── Configuration ────────────────────────────────────────────────
NUM_RECORDS = 5500

# Azure VM types with realistic cost-per-hour pricing (USD)
VM_TYPES = {
    "Standard_B1s":   {"cpu_base": 15, "mem_base": 30, "cost": 0.0104},
    "Standard_B2s":   {"cpu_base": 25, "mem_base": 40, "cost": 0.0416},
    "Standard_B2ms":  {"cpu_base": 30, "mem_base": 45, "cost": 0.0832},
    "Standard_D2s_v3":{"cpu_base": 40, "mem_base": 50, "cost": 0.096},
    "Standard_D4s_v3":{"cpu_base": 50, "mem_base": 55, "cost": 0.192},
    "Standard_D8s_v3":{"cpu_base": 55, "mem_base": 60, "cost": 0.384},
    "Standard_E2s_v3":{"cpu_base": 35, "mem_base": 65, "cost": 0.126},
    "Standard_E4s_v3":{"cpu_base": 45, "mem_base": 70, "cost": 0.252},
    "Standard_F2s_v2":{"cpu_base": 60, "mem_base": 40, "cost": 0.085},
    "Standard_F4s_v2":{"cpu_base": 70, "mem_base": 45, "cost": 0.169},
    "Standard_NC6":   {"cpu_base": 75, "mem_base": 50, "cost": 0.90},
    "Standard_NV6":   {"cpu_base": 65, "mem_base": 55, "cost": 1.14},
}

# Azure regions with cost multipliers
REGIONS = {
    "East US":        1.00,
    "West US":        1.02,
    "Central US":     1.01,
    "West Europe":    1.08,
    "North Europe":   1.05,
    "Southeast Asia": 0.95,
    "East Asia":      1.10,
    "Australia East": 1.12,
    "UK South":       1.07,
    "Canada Central": 1.03,
}

# Resource groups / departments
DEPARTMENTS = ["Engineering", "Marketing", "Data Science", "DevOps", "QA", "Finance", "HR"]


def generate_dataset():
    """Generate a realistic synthetic cloud usage dataset."""
    records = []

    # Time range: last 90 days
    end_date = datetime(2026, 4, 10)
    start_date = end_date - timedelta(days=90)

    vm_type_names = list(VM_TYPES.keys())
    region_names = list(REGIONS.keys())

    for i in range(NUM_RECORDS):
        # ── Resource identity ──────────────────────────────────
        resource_id = f"vm-{i+1:04d}"
        vm_type = np.random.choice(vm_type_names)
        region = np.random.choice(region_names)
        department = np.random.choice(DEPARTMENTS)
        vm_config = VM_TYPES[vm_type]
        region_multiplier = REGIONS[region]

        # ── Random timestamp ───────────────────────────────────
        random_days = np.random.uniform(0, 90)
        timestamp = start_date + timedelta(days=random_days)

        # ── Usage metrics with realistic patterns ──────────────
        # Determine resource behavior type
        behavior = np.random.choice(
            ["normal", "idle", "overprovisioned", "spike", "anomaly"],
            p=[0.50, 0.15, 0.15, 0.12, 0.08]
        )

        if behavior == "normal":
            cpu_usage = np.clip(vm_config["cpu_base"] + np.random.normal(0, 15), 20, 95)
            memory_usage = np.clip(vm_config["mem_base"] + np.random.normal(0, 12), 25, 95)
            disk_usage = np.clip(np.random.normal(50, 15), 10, 90)

        elif behavior == "idle":
            # Low usage but still running (waste)
            cpu_usage = np.clip(np.random.normal(5, 3), 0.5, 15)
            memory_usage = np.clip(np.random.normal(10, 5), 2, 25)
            disk_usage = np.clip(np.random.normal(15, 8), 5, 40)

        elif behavior == "overprovisioned":
            # Using expensive VM but low utilization
            cpu_usage = np.clip(np.random.normal(20, 8), 5, 35)
            memory_usage = np.clip(np.random.normal(25, 10), 10, 40)
            disk_usage = np.clip(np.random.normal(30, 10), 10, 50)

        elif behavior == "spike":
            # Sudden high usage
            cpu_usage = np.clip(np.random.normal(85, 8), 70, 100)
            memory_usage = np.clip(np.random.normal(80, 10), 65, 100)
            disk_usage = np.clip(np.random.normal(75, 12), 50, 95)

        else:  # anomaly
            # Unusual patterns - high cost, erratic usage
            cpu_usage = np.clip(np.random.uniform(0, 100), 0, 100)
            memory_usage = np.clip(np.random.uniform(0, 100), 0, 100)
            disk_usage = np.clip(np.random.uniform(0, 100), 0, 100)

        # ── Network metrics ────────────────────────────────────
        network_in = np.clip(np.random.exponential(50) * (cpu_usage / 50), 0.1, 500)
        network_out = np.clip(np.random.exponential(30) * (cpu_usage / 50), 0.1, 300)

        # ── Uptime and cost ────────────────────────────────────
        uptime_hours = np.clip(np.random.normal(18, 5), 1, 24)

        # Base cost with region multiplier
        cost_per_hour = round(vm_config["cost"] * region_multiplier, 4)

        # Total cost with usage-based adjustments
        usage_factor = 1.0
        if behavior == "spike":
            usage_factor = 1.3  # Burst pricing premium
        elif behavior == "anomaly":
            usage_factor = np.random.uniform(0.8, 2.5)  # Erratic

        total_cost = round(cost_per_hour * uptime_hours * usage_factor, 4)

        # ── Build record ───────────────────────────────────────
        records.append({
            "resource_id": resource_id,
            "vm_type": vm_type,
            "cpu_usage": round(cpu_usage, 2),
            "memory_usage": round(memory_usage, 2),
            "disk_usage": round(disk_usage, 2),
            "network_in": round(network_in, 2),
            "network_out": round(network_out, 2),
            "uptime_hours": round(uptime_hours, 2),
            "region": region,
            "department": department,
            "cost_per_hour": cost_per_hour,
            "total_cost": total_cost,
            "behavior": behavior,
            "timestamp": timestamp.strftime("%Y-%m-%d %H:%M:%S"),
        })

    df = pd.DataFrame(records)

    # Save to CSV
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    os.makedirs(data_dir, exist_ok=True)
    output_path = os.path.join(data_dir, "cloud_usage_data.csv")
    df.to_csv(output_path, index=False)

    print(f"[Success] Dataset generated: {len(df)} records -> {output_path}")
    print(f"\n[Info] Behavior Distribution:")
    print(df["behavior"].value_counts().to_string())
    print(f"\n[Info] Cost Statistics:")
    print(df["total_cost"].describe().to_string())

    return df


if __name__ == "__main__":
    generate_dataset()
