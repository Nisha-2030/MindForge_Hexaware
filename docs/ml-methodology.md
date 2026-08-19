# Machine Learning & Statistical Methodology
**Intelligent Survey Data Validation Platform**

---

## 1. Unsupervised Anomaly Detection

### 1.1 Primary Model: Isolation Forest
Isolation Forest isolates observations by randomly selecting a feature and randomly selecting a split value between the maximum and minimum values of the selected feature.
- **Why Isolation Forest**: Highly robust for tabular survey schedules, scales linearly with sample size $O(n)$, and does not rely on Euclidean distance assumptions that break down in mixed demographic data.
- **Hyperparameters**:
  - `n_estimators`: 120 decision trees
  - `contamination`: 0.04 (estimated typical data entry / edge-case rate)
  - `features`: `age`, `household_size`, `hours_worked_week`, `monthly_earnings`, `completion_time_minutes`, `hourly_rate`, `time_per_question`.
- **Score Normalization**:
  $$\text{Score}_{\text{norm}} = 1.0 - \frac{s - s_{\min}}{s_{\max} - s_{\min}}$$

### 1.2 Secondary Model: Local Outlier Factor (LOF)
Measures the local deviation of density of a given data point with respect to its $k$-nearest neighbors.
- **Use Case**: Detects local demographic contradictions (e.g. high earnings or atypical hours within an otherwise homogeneous rural cluster).
- **Hyperparameters**: $k=25$ neighbors, contamination $= 0.03$.

### 1.3 Clustering & Spatial Drift: DBSCAN
Density-Based Spatial Clustering of Applications with Noise isolates atypical sub-groups into noise labels ($\text{label} = -1$) when they do not belong to established demographic clusters.

---

## 2. Statistical Tests & Drift Detectors

### 2.1 Two-Sample Kolmogorov-Smirnov (KS) Test
Tests the null hypothesis that historical and current continuous variables (e.g. completion velocity or weekly wages) are drawn from the same continuous distribution:
$$D = \sup_x |F_1(x) - F_2(x)|$$
Flagged when $p < 0.05$ and $D > 0.15$.

### 2.2 Chi-Square Goodness-of-Fit
Tests categorical frequency distributions (e.g. employment status, educational level) against baseline expected proportions:
$$\chi^2 = \sum_{i=1}^k \frac{(O_i - E_i)^2}{E_i}$$

### 2.3 Time-Series Trajectory: EWMA & Rolling 3-Sigma Bounds
Exponentially Weighted Moving Average provides trend smoothing:
$$\text{EWMA}_t = \alpha Y_t + (1-\alpha) \text{EWMA}_{t-1}$$
Control bounds: $[\text{EWMA}_t - 2.5\sigma_t, \text{EWMA}_t + 2.5\sigma_t]$.

---

## 3. Duplicate & Text Similarity Engine
Free-text interview remarks are vectorized using unigram and bigram TF-IDF with English stop-word removal. Cosine similarity between interview remarks:
$$\text{Sim}(u, v) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|_2 \|\mathbf{v}\|_2}$$
Pairs exceeding $\text{Sim} \ge 0.85$ are flagged as potential copied entries for field supervisor review.

---

## 4. Probabilistic Risk Synthesis Formula
Composite Risk Score (0 to 100):
$$\text{Risk Score} = w_{\text{rule}} R_{\text{rule}} + w_{\text{hist}} R_{\text{hist}} + w_{\text{ml}} R_{\text{ml}} + w_{\text{enum}} R_{\text{enum}} + w_{\text{clu}} R_{\text{clu}}$$
Where default weights are:
- $w_{\text{rule}} = 0.30$ (Deterministic Rules)
- $w_{\text{hist}} = 0.20$ (Historical Baseline Deviations)
- $w_{\text{ml}} = 0.25$ (Isolation Forest + LOF)
- $w_{\text{enum}} = 0.15$ (Enumerator Peer Deviation)
- $w_{\text{clu}} = 0.10$ (Cluster & Temporal Drift)

Trust Score is defined as:
$$\text{Trust Score} = 100.0 - \text{Risk Score}$$
