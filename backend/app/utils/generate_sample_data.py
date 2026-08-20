import os
import random
import pandas as pd
import numpy as np

def generate_realistic_survey_data(output_path: str, num_rows: int = 1050):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    random.seed(42)
    np.random.seed(42)

    education_levels = ["High School", "Bachelor's", "Master's", "Doctorate", "Associate Degree", "Other"]
    employment_types = ["Full-time", "Part-time", "Student", "Self-employed", "Unemployed", "Retired"]
    genders = ["Female", "Male", "Non-Binary", "Prefer not to say"]
    
    positive_comments = [
        "The platform experience is very smooth and intuitive.",
        "Really liked the quick responsiveness and customer support.",
        "Great features overall, highly recommend for team workflows.",
        "Solid interface, helps our organization save considerable time.",
        "Very satisfied with the ease of use and clean user interface."
    ]
    neutral_comments = [
        "Good tool, though has room for occasional UX improvements.",
        "Average experience, meets basic expectations for survey needs.",
        "Fair product overall, would love to see more automation options.",
        "Decent functionality, learning curve is moderate."
    ]
    critical_comments = [
        "Frequent minor glitches and difficult navigation on mobile.",
        "Support response time could definitely be faster.",
        "Pricing is somewhat high for the current feature set provided."
    ]
    all_comments = positive_comments + neutral_comments + critical_comments

    records = []
    
    # 1. Generate ~850 Normal High-Quality Responses
    for i in range(1, 851):
        resp_id = f"R{i:04d}"
        age = int(np.random.normal(34, 11))
        age = max(18, min(75, age))
        gender = random.choice(genders)
        
        if age < 23:
            edu = random.choice(["High School", "Bachelor's", "Student"])
            emp = random.choice(["Student", "Part-time", "Unemployed"])
            income = int(np.random.uniform(5000, 30000))
            exp = random.randint(0, 3)
        elif age > 65:
            edu = random.choice(education_levels)
            emp = random.choice(["Retired", "Part-time"])
            income = int(np.random.uniform(25000, 85000))
            exp = random.randint(25, 45)
        else:
            edu = random.choice(["Bachelor's", "Master's", "Doctorate", "Associate Degree"])
            emp = random.choice(["Full-time", "Self-employed", "Part-time"])
            income = int(np.random.normal(75000, 25000))
            income = max(20000, min(190000, income))
            exp = max(1, min(age - 20, random.randint(2, 30)))

        # Ratings with correlated satisfaction
        base_sat = random.choice([3, 4, 4, 5, 5, 2, 3])
        q1 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q2 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q3 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q4 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q5 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q6 = max(1, min(10, base_sat * 2 + random.randint(-1, 0))) # NPS
        q7 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q8 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q9 = max(1, min(5, base_sat + random.randint(-1, 1)))
        q10 = max(1, min(5, base_sat + random.randint(-1, 1)))

        completion_time = int(np.random.normal(340, 60))
        completion_time = max(95, min(800, completion_time))
        
        feedback = random.choice(all_comments) if random.random() > 0.3 else ""

        records.append({
            "response_id": resp_id,
            "respondent_age": age,
            "gender": gender,
            "education": edu,
            "employment_status": emp,
            "annual_income": income,
            "experience_years": exp,
            "q1_satisfaction": q1,
            "q2_ease_of_use": q2,
            "q3_support_quality": q3,
            "q4_feature_variety": q4,
            "q5_value_for_money": q5,
            "q6_recommend_nps": q6,
            "q7_interface_design": q7,
            "q8_reliability": q8,
            "q9_learning_curve": q9,
            "q10_overall_experience": q10,
            "completion_time_seconds": completion_time,
            "feedback_text": feedback
        })

    curr_id = 851

    # 2. Inject Exact Duplicates (~40 responses / ~4%)
    for _ in range(20):
        source_idx = random.randint(50, 400)
        dup_row = dict(records[source_idx])
        dup_row["response_id"] = f"R{curr_id:04d}"
        records.append(dup_row)
        curr_id += 1
        
        dup_row_2 = dict(records[source_idx])
        dup_row_2["response_id"] = f"R{curr_id:04d}"
        records.append(dup_row_2)
        curr_id += 1

    # 3. Inject Near Duplicates with TF-IDF cosine / near identical values (~30 responses)
    near_dup_base_text = "The survey platform response speed is remarkably fast and the customer support was helpful throughout."
    for _ in range(15):
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 29,
            "gender": "Female",
            "education": "Master's",
            "employment_status": "Full-time",
            "annual_income": 82000,
            "experience_years": 6,
            "q1_satisfaction": 4,
            "q2_ease_of_use": 4,
            "q3_support_quality": 4,
            "q4_feature_variety": 4,
            "q5_value_for_money": 4,
            "q6_recommend_nps": 8,
            "q7_interface_design": 4,
            "q8_reliability": 4,
            "q9_learning_curve": 4,
            "q10_overall_experience": 4,
            "completion_time_seconds": 290,
            "feedback_text": near_dup_base_text
        })
        curr_id += 1
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 29,
            "gender": "Female",
            "education": "Master's",
            "employment_status": "Full-time",
            "annual_income": 82500,
            "experience_years": 6,
            "q1_satisfaction": 4,
            "q2_ease_of_use": 4,
            "q3_support_quality": 4,
            "q4_feature_variety": 4,
            "q5_value_for_money": 4,
            "q6_recommend_nps": 8,
            "q7_interface_design": 4,
            "q8_reliability": 4,
            "q9_learning_curve": 4,
            "q10_overall_experience": 4,
            "completion_time_seconds": 295,
            "feedback_text": "The survey platform response speed is remarkably fast and the customer support was very helpful throughout!"
        })
        curr_id += 1

    # 4. Inject Straight-Liners (~30 responses - e.g. all 5s, all 1s, all 3s)
    for _ in range(10):
        # All 5s
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 31,
            "gender": "Male",
            "education": "Bachelor's",
            "employment_status": "Full-time",
            "annual_income": 65000,
            "experience_years": 7,
            "q1_satisfaction": 5, "q2_ease_of_use": 5, "q3_support_quality": 5, "q4_feature_variety": 5, "q5_value_for_money": 5,
            "q6_recommend_nps": 10, "q7_interface_design": 5, "q8_reliability": 5, "q9_learning_curve": 5, "q10_overall_experience": 5,
            "completion_time_seconds": 45, # Also fast
            "feedback_text": "Great great great great great"
        })
        curr_id += 1
        # All 1s
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 42,
            "gender": "Female",
            "education": "Bachelor's",
            "employment_status": "Part-time",
            "annual_income": 40000,
            "experience_years": 12,
            "q1_satisfaction": 1, "q2_ease_of_use": 1, "q3_support_quality": 1, "q4_feature_variety": 1, "q5_value_for_money": 1,
            "q6_recommend_nps": 1, "q7_interface_design": 1, "q8_reliability": 1, "q9_learning_curve": 1, "q10_overall_experience": 1,
            "completion_time_seconds": 38,
            "feedback_text": "bad bad bad bad bad"
        })
        curr_id += 1
        # All 3s
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 26,
            "gender": "Non-Binary",
            "education": "High School",
            "employment_status": "Student",
            "annual_income": 12000,
            "experience_years": 1,
            "q1_satisfaction": 3, "q2_ease_of_use": 3, "q3_support_quality": 3, "q4_feature_variety": 3, "q5_value_for_money": 3,
            "q6_recommend_nps": 5, "q7_interface_design": 3, "q8_reliability": 3, "q9_learning_curve": 3, "q10_overall_experience": 3,
            "completion_time_seconds": 210,
            "feedback_text": "N/A"
        })
        curr_id += 1

    # 5. Inject Fast Completion Speeders (< 20s vs median 340s) (~25 responses)
    for _ in range(25):
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": random.randint(20, 50),
            "gender": random.choice(genders),
            "education": random.choice(education_levels),
            "employment_status": random.choice(employment_types),
            "annual_income": random.randint(30000, 90000),
            "experience_years": random.randint(1, 15),
            "q1_satisfaction": random.randint(1, 5),
            "q2_ease_of_use": random.randint(1, 5),
            "q3_support_quality": random.randint(1, 5),
            "q4_feature_variety": random.randint(1, 5),
            "q5_value_for_money": random.randint(1, 5),
            "q6_recommend_nps": random.randint(1, 10),
            "q7_interface_design": random.randint(1, 5),
            "q8_reliability": random.randint(1, 5),
            "q9_learning_curve": random.randint(1, 5),
            "q10_overall_experience": random.randint(1, 5),
            "completion_time_seconds": random.randint(6, 18), # Bot/Speeder
            "feedback_text": "quick test"
        })
        curr_id += 1

    # 6. Inject Out-of-Range & Invalid Rules (~25 responses)
    for _ in range(10):
        # Invalid Age (< 1 or > 120)
        invalid_age = random.choice([-5, 142, 210, 0])
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": invalid_age,
            "gender": "Male",
            "education": "Bachelor's",
            "employment_status": "Full-time",
            "annual_income": 70000,
            "experience_years": 8,
            "q1_satisfaction": 4, "q2_ease_of_use": 4, "q3_support_quality": 3, "q4_feature_variety": 4, "q5_value_for_money": 4,
            "q6_recommend_nps": 8, "q7_interface_design": 4, "q8_reliability": 4, "q9_learning_curve": 3, "q10_overall_experience": 4,
            "completion_time_seconds": 310,
            "feedback_text": "Standard response with age anomaly"
        })
        curr_id += 1

    for _ in range(10):
        # Invalid Ratings (> 5 or < 1)
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 35,
            "gender": "Female",
            "education": "Master's",
            "employment_status": "Full-time",
            "annual_income": 85000,
            "experience_years": 10,
            "q1_satisfaction": 9, # Out of range rating!
            "q2_ease_of_use": 0, # Out of range rating!
            "q3_support_quality": 4, "q4_feature_variety": 4, "q5_value_for_money": 4,
            "q6_recommend_nps": 15, # Out of range NPS!
            "q7_interface_design": 4, "q8_reliability": 4, "q9_learning_curve": 4, "q10_overall_experience": 4,
            "completion_time_seconds": 320,
            "feedback_text": "Invalid rating scale inputs"
        })
        curr_id += 1

    # 7. Inject Missing Values in required fields (~20 responses)
    for _ in range(15):
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": np.nan,
            "gender": "",
            "education": "Bachelor's",
            "employment_status": "",
            "annual_income": np.nan,
            "experience_years": np.nan,
            "q1_satisfaction": 4, "q2_ease_of_use": np.nan, "q3_support_quality": 3, "q4_feature_variety": np.nan, "q5_value_for_money": 4,
            "q6_recommend_nps": 7, "q7_interface_design": 4, "q8_reliability": np.nan, "q9_learning_curve": 4, "q10_overall_experience": 4,
            "completion_time_seconds": 180,
            "feedback_text": ""
        })
        curr_id += 1

    # 8. Inject ML Outliers / Multi-dimensional Inconsistencies (~20 responses)
    for _ in range(15):
        records.append({
            "response_id": f"R{curr_id:04d}",
            "respondent_age": 19,
            "gender": "Male",
            "education": "Doctorate",
            "employment_status": "Student",
            "annual_income": 950000, # Massive outlier income
            "experience_years": 38, # 38 years experience at age 19
            "q1_satisfaction": 1, "q2_ease_of_use": 5, "q3_support_quality": 1, "q4_feature_variety": 5, "q5_value_for_money": 1,
            "q6_recommend_nps": 10, "q7_interface_design": 1, "q8_reliability": 5, "q9_learning_curve": 1, "q10_overall_experience": 5,
            "completion_time_seconds": 4900, # Outlier duration
            "feedback_text": "Totally incoherent submission with contradicting profile metrics."
        })
        curr_id += 1

    df = pd.DataFrame(records)
    # Shuffle slightly while keeping order logical
    df.to_csv(output_path, index=False)
    print(f"Successfully generated {len(df)} survey responses to {output_path}")
    return df

if __name__ == "__main__":
    generate_realistic_survey_data("C:/Users/EBIN/.gemini/antigravity/scratch/surveytrust-ai/sample_data/sample_survey.csv", 1050)
