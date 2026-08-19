"""
Synthetic PLFS Data Generator
Ministry of Statistics and Programme Implementation (MoSPI) / National Statistical Office (NSO)
Periodic Labour Force Survey (PLFS) Simulation Engine

Generates:
- Historical Baselines (2024, 2025)
- Current Survey Dataset (2026)
- Controlled Injected Anomalies for Benchmark Evaluation (Enumerator bias, Cluster anomaly,
  Temporal drift, Duplicates, Impossible combinations, Missing values)
"""

import os
import random
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

random.seed(42)
np.random.seed(42)

STATES_DISTRICTS = {
    "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik", "Aurangabad"],
    "Uttar Pradesh": ["Lucknow", "Varanasi", "Kanpur", "Prayagraj", "Agra", "Ghaziabad"],
    "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
    "Karnataka": ["Bengaluru Urban", "Mysuru", "Hubballi-Dharwad", "Belagavi", "Mangaluru"],
    "West Bengal": ["Kolkata", "Howrah", "North 24 Parganas", "Darjeeling", "Murshidabad"],
    "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar"],
    "Kerala": ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam"],
    "Bihar": ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Darbhanga"],
    "Rajasthan": ["Jaipur", "Jodhpur", "Kota", "Bikaner", "Udaipur"],
    "Madhya Pradesh": ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain"]
}

EDUCATIONS = [
    "Not Literate",
    "Literate without formal schooling",
    "Below Primary",
    "Primary",
    "Middle",
    "Secondary",
    "Higher Secondary",
    "Diploma / Certificate",
    "Graduate",
    "Post Graduate & Above"
]
EDU_WEIGHTS = [0.12, 0.03, 0.07, 0.12, 0.16, 0.18, 0.14, 0.04, 0.10, 0.04]

GENDERS = ["Male", "Female", "Transgender"]
GENDER_WEIGHTS = [0.51, 0.485, 0.005]

EMPLOYMENT_STATUSES = ["Employed", "Unemployed", "Out of Labour Force (Student/Homemaker/Retired)"]
EMP_STATUS_WEIGHTS_15_59 = [0.55, 0.06, 0.39]
EMP_STATUS_WEIGHTS_UNDER15 = [0.00, 0.00, 1.00]
EMP_STATUS_WEIGHTS_60PLUS = [0.18, 0.01, 0.81]

LABOUR_FORCE_STATUSES = {
    "Employed": ["Self-Employed (Own Account)", "Self-Employed (Employer)", "Helper in HH Enterprise", "Regular Wage/Salaried", "Casual Labour (Public Works)", "Casual Labour (Other)"],
    "Unemployed": ["Seeking Work (First Time)", "Seeking Work (Other)", "Available but not actively seeking"],
    "Out of Labour Force (Student/Homemaker/Retired)": ["Attending Educational Institution", "Attending Domestic Duties only", "Rentiers/Pensioners", "Unable to work (Disability)", "Others"]
}

INDUSTRY_NICS = [
    "01 - Agriculture & Allied",
    "10 - Manufacturing of Food",
    "28 - Machinery & Equipment",
    "41 - Construction of Buildings",
    "47 - Retail Trade",
    "49 - Land Transport",
    "56 - Food & Beverage Services",
    "62 - Computer Programming & IT",
    "84 - Public Administration",
    "85 - Education",
    "86 - Human Health Activities"
]

OCCUPATION_NCOS = [
    "11 - Chief Executives & Senior Officials",
    "21 - Science & Engineering Professionals",
    "22 - Health Professionals",
    "23 - Teaching Professionals",
    "33 - Business & Administration Associates",
    "41 - General Office Clerks",
    "52 - Sales Workers",
    "61 - Market-oriented Skilled Agricultural Workers",
    "71 - Building & Related Trades",
    "83 - Drivers & Mobile Plant Operators",
    "91 - Cleaners & Helpers",
    "93 - Labourers in Mining & Construction"
]

SOCIAL_GROUPS = ["Scheduled Tribe (ST)", "Scheduled Caste (SC)", "Other Backward Class (OBC)", "General / Others"]
SOCIAL_WEIGHTS = [0.09, 0.19, 0.44, 0.28]

MARITAL_STATUSES = ["Never Married", "Currently Married", "Widowed", "Divorced / Separated"]
MARITAL_WEIGHTS = [0.38, 0.55, 0.06, 0.01]

SAMPLE_REMARKS = [
    "Normal household verification completed. All certificates verified.",
    "Respondent was cooperative. Family income reported through casual work.",
    "Agricultural household with seasonal employment variation.",
    "Urban respondent employed in IT software firm with regular wage.",
    "Homemaker looking after domestic chores and child education.",
    "Student pursuing higher secondary education with no economic activity.",
    "Self-employed shopkeeper in retail grocery market.",
    "Construction worker with weekly cash wages.",
    "Retired government servant receiving monthly pension."
]


def generate_single_record(record_idx, year, month, state, district, enumerator_id, supervisor_id, cluster_id, hh_id, person_idx):
    age = int(np.clip(np.random.normal(34, 18), 1, 92))
    gender = np.random.choice(GENDERS, p=GENDER_WEIGHTS)
    education = np.random.choice(EDUCATIONS, p=EDU_WEIGHTS)
    social_group = np.random.choice(SOCIAL_GROUPS, p=SOCIAL_WEIGHTS)
    
    if age < 18:
        marital_status = "Never Married"
    elif age < 30:
        marital_status = np.random.choice(["Never Married", "Currently Married"], p=[0.6, 0.4])
    else:
        marital_status = np.random.choice(MARITAL_STATUSES, p=MARITAL_WEIGHTS)
        
    if age < 15:
        emp_status = "Out of Labour Force (Student/Homemaker/Retired)"
        lf_detail = "Attending Educational Institution" if age >= 5 else "Others"
        emp_type = "Not Applicable"
        nic = "None"
        nco = "None"
        hours_worked = 0
        monthly_earnings = 0
    elif age >= 60:
        emp_status = np.random.choice(EMPLOYMENT_STATUSES, p=EMP_STATUS_WEIGHTS_60PLUS)
        lf_detail = random.choice(LABOUR_FORCE_STATUSES[emp_status])
        if emp_status == "Employed":
            emp_type = random.choice(["Self-Employed (Own Account)", "Casual Labour (Other)", "Regular Wage/Salaried"])
            nic = random.choice(INDUSTRY_NICS)
            nco = random.choice(OCCUPATION_NCOS)
            hours_worked = int(np.clip(np.random.normal(32, 10), 8, 56))
            monthly_earnings = int(np.clip(np.random.normal(18000, 9000), 4000, 75000))
        else:
            emp_type = "Not Applicable"
            nic = "None"
            nco = "None"
            hours_worked = 0
            monthly_earnings = 0
    else:
        emp_status = np.random.choice(EMPLOYMENT_STATUSES, p=EMP_STATUS_WEIGHTS_15_59)
        lf_detail = random.choice(LABOUR_FORCE_STATUSES[emp_status])
        if emp_status == "Employed":
            emp_type = random.choice(["Regular Wage/Salaried", "Self-Employed (Own Account)", "Casual Labour (Other)", "Self-Employed (Employer)"])
            nic = random.choice(INDUSTRY_NICS)
            nco = random.choice(OCCUPATION_NCOS)
            hours_worked = int(np.clip(np.random.normal(44, 8), 12, 70))
            if "Salaried" in emp_type or "Employer" in emp_type:
                monthly_earnings = int(np.clip(np.random.normal(32000, 16000), 10000, 180000))
            elif "Casual" in emp_type:
                monthly_earnings = int(np.clip(np.random.normal(12000, 3500), 3000, 22000))
            else:
                monthly_earnings = int(np.clip(np.random.normal(24000, 11000), 6000, 110000))
        else:
            emp_type = "Not Applicable"
            nic = "None"
            nco = "None"
            hours_worked = 0
            monthly_earnings = 0

    completion_time = int(np.clip(np.random.normal(25, 6), 10, 60))
    survey_day = random.randint(1, 28)
    survey_date = f"{year}-{month:02d}-{survey_day:02d}"
    remark = random.choice(SAMPLE_REMARKS)

    return {
        "record_id": f"PLFS_{year}_{record_idx:06d}",
        "survey_id": "PLFS",
        "round": f"Round-{(year - 2023) + 79}",
        "year": year,
        "month": month,
        "state": state,
        "district": district,
        "region": f"{state}_Region_{hash(district) % 4 + 1}",
        "stratum": "Urban" if "Mumbai" in district or "Bengaluru" in district or "Chennai" in district or "Kolkata" in district or "Delhi" in district else "Rural",
        "cluster_id": cluster_id,
        "household_id": hh_id,
        "person_id": f"{hh_id}_P{person_idx:02d}",
        "enumerator_id": enumerator_id,
        "supervisor_id": supervisor_id,
        "age": age,
        "gender": gender,
        "education": education,
        "social_group": social_group,
        "marital_status": marital_status,
        "household_size": random.randint(2, 6),
        "employment_status": emp_status,
        "labour_force_status": lf_detail,
        "employment_type": emp_type,
        "industry_nic": nic,
        "occupation_nco": nco,
        "hours_worked_week": hours_worked,
        "monthly_earnings": monthly_earnings,
        "survey_date": survey_date,
        "completion_time_minutes": completion_time,
        "remarks": remark,
        "injected_anomaly_type": "Normal"
    }


def generate_plfs_datasets(output_dir=r"C:\Users\EBIN\.gemini\antigravity\scratch\plfs-survey-intelligence\data"):
    os.makedirs(output_dir, exist_ok=True)
    print("Generating Synthetic PLFS Datasets for 2024, 2025, 2026...")

    all_records = []
    record_counter = 1

    enumerator_pool = [f"ENUM_{i:03d}" for i in range(101, 141)]
    supervisor_pool = [f"SUP_{i:02d}" for i in range(1, 11)]

    # 1. Historical Dataset: 2024 (3,500 records) and 2025 (3,500 records)
    for year in [2024, 2025]:
        for month in range(1, 13):
            month_records_target = 300
            for _ in range(month_records_target):
                state = random.choice(list(STATES_DISTRICTS.keys()))
                district = random.choice(STATES_DISTRICTS[state])
                enum_id = random.choice(enumerator_pool)
                sup_id = random.choice(supervisor_pool)
                cluster_id = f"CLU_{state[:3].upper()}_{random.randint(100, 250)}"
                hh_id = f"HH_{cluster_id}_{random.randint(1, 40):03d}"
                person_idx = random.randint(1, 5)

                rec = generate_single_record(record_counter, year, month, state, district, enum_id, sup_id, cluster_id, hh_id, person_idx)
                all_records.append(rec)
                record_counter += 1

    # 2. Current Dataset: 2026 (4,200 records) with Controlled Injected Anomalies
    year = 2026
    current_records = []
    for month in range(1, 7):
        month_records_target = 700
        for _ in range(month_records_target):
            state = random.choice(list(STATES_DISTRICTS.keys()))
            district = random.choice(STATES_DISTRICTS[state])
            enum_id = random.choice(enumerator_pool)
            sup_id = random.choice(supervisor_pool)
            cluster_id = f"CLU_{state[:3].upper()}_{random.randint(100, 250)}"
            hh_id = f"HH_{cluster_id}_{random.randint(1, 50):03d}"
            person_idx = random.randint(1, 5)

            rec = generate_single_record(record_counter, year, month, state, district, enum_id, sup_id, cluster_id, hh_id, person_idx)
            current_records.append(rec)
            record_counter += 1

    print("Injecting controlled synthetic anomalies into 2026 dataset...")

    # Anomaly 1: Enumerator Bias - ENUM_102 reports abnormally high employment (78% vs 52% baseline)
    for r in current_records:
        if r["enumerator_id"] == "ENUM_102":
            if r["age"] >= 16:
                r["employment_status"] = "Employed"
                r["labour_force_status"] = "Regular Wage/Salaried"
                r["employment_type"] = "Regular Wage/Salaried"
                r["industry_nic"] = "47 - Retail Trade"
                r["occupation_nco"] = "52 - Sales Workers"
                r["hours_worked_week"] = 48
                r["monthly_earnings"] = 28000
                r["completion_time_minutes"] = random.randint(4, 7)
                r["injected_anomaly_type"] = "Enumerator Bias"

    # Anomaly 2: Cluster Anomaly - CLU_MAH_204 reports 85% high tech IT employment in rural zone
    for r in current_records:
        if r["cluster_id"] == "CLU_MAH_204":
            if r["age"] >= 20:
                r["employment_status"] = "Employed"
                r["labour_force_status"] = "Regular Wage/Salaried"
                r["industry_nic"] = "62 - Computer Programming & IT"
                r["occupation_nco"] = "21 - Science & Engineering Professionals"
                r["education"] = "Post Graduate & Above"
                r["monthly_earnings"] = 165000
                r["hours_worked_week"] = 65
                r["injected_anomaly_type"] = "Cluster Demographic Shift"

    # Anomaly 3: Temporal Spike in Month 6 - Uttar Pradesh
    for r in current_records:
        if r["month"] == 6 and r["state"] == "Uttar Pradesh":
            if r["age"] >= 15 and random.random() < 0.65:
                r["employment_status"] = "Employed"
                r["labour_force_status"] = "Casual Labour (Public Works)"
                r["employment_type"] = "Casual Labour (Public Works)"
                r["industry_nic"] = "41 - Construction of Buildings"
                r["hours_worked_week"] = 52
                r["injected_anomaly_type"] = "Temporal Drift Spike"

    # Anomaly 4: Extreme Outliers & Logic Inconsistencies
    outlier_indices = random.sample(range(len(current_records)), 50)
    for i, idx in enumerate(outlier_indices):
        rec = current_records[idx]
        if i % 4 == 0:
            rec["age"] = 8
            rec["education"] = "Graduate"
            rec["employment_status"] = "Employed"
            rec["labour_force_status"] = "Regular Wage/Salaried"
            rec["occupation_nco"] = "22 - Health Professionals"
            rec["monthly_earnings"] = 95000
            rec["hours_worked_week"] = 50
            rec["injected_anomaly_type"] = "Domain Rule Inconsistency (Child Doctor)"
        elif i % 4 == 1:
            rec["hours_worked_week"] = 135
            rec["monthly_earnings"] = 1000
            rec["injected_anomaly_type"] = "Extreme Value Outlier (Hours > 120)"
        elif i % 4 == 2:
            rec["employment_status"] = "Employed"
            rec["hours_worked_week"] = 0
            rec["monthly_earnings"] = 0
            rec["injected_anomaly_type"] = "Cross-Field Contradiction"
        else:
            rec["completion_time_minutes"] = 1
            rec["injected_anomaly_type"] = "Suspicious Rapid Execution"

    # Anomaly 5: Duplicate remarks
    copied_text = "Verified through local ward member. Household was fully cooperative and registered."
    for r in current_records:
        if r["enumerator_id"] == "ENUM_115" and random.random() < 0.7:
            r["remarks"] = copied_text
            r["household_size"] = 4
            r["completion_time_minutes"] = 12
            if r["injected_anomaly_type"] == "Normal":
                r["injected_anomaly_type"] = "Text Duplicate & Pattern Copy"

    all_records.extend(current_records)
    df_all = pd.DataFrame(all_records)

    df_historical = df_all[df_all["year"] < 2026].copy()
    df_current_2026 = df_all[df_all["year"] == 2026].copy()

    all_path = os.path.join(output_dir, "plfs_master_simulated.csv")
    hist_path = os.path.join(output_dir, "plfs_historical_2024_2025.csv")
    curr_path = os.path.join(output_dir, "plfs_current_2026.csv")
    curr_json = os.path.join(output_dir, "plfs_current_2026.json")

    df_all.to_csv(all_path, index=False)
    df_historical.to_csv(hist_path, index=False)
    df_current_2026.to_csv(curr_path, index=False)
    df_current_2026.head(500).to_json(curr_json, orient="records", indent=2)

    print(f"Generated {len(df_all)} total PLFS records.")
    print(f"  -> Historical (2024-2025): {len(df_historical)} records in {hist_path}")
    print(f"  -> Current (2026): {len(df_current_2026)} records in {curr_path}")
    print(f"  -> Injected anomalies in 2026 dataset: {(df_current_2026['injected_anomaly_type'] != 'Normal').sum()} records")


if __name__ == "__main__":
    generate_plfs_datasets()
