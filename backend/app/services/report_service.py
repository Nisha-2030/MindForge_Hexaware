"""
Reporting Service
Generates:
- Validation Summary Reports
- Record Anomaly Reports
- Enumerator Performance Diagnostic Reports
- Cluster & Aggregate Quality Reports
- Export formats: HTML/PDF Printable, CSV, and JSON
"""

import os
import json
import pandas as pd
from datetime import datetime
from typing import Dict, Any, List
from backend.app.core.config import settings

class ReportService:
    def __init__(self):
        self.reports_dir = settings.REPORTS_DIR
        os.makedirs(self.reports_dir, exist_ok=True)

    def generate_html_report(
        self,
        report_id: str,
        title: str,
        report_type: str,
        summary_metrics: Dict[str, Any],
        anomalies: List[Dict[str, Any]],
        enumerators: List[Dict[str, Any]]
    ) -> str:
        file_name = f"{report_id}.html"
        file_path = os.path.join(self.reports_dir, file_name)

        anomaly_rows = "".join([
            f"""<tr>
                <td style='padding:8px;border:1px solid #ddd;'>{a.get('record_id')}</td>
                <td style='padding:8px;border:1px solid #ddd;'>{a.get('state')}</td>
                <td style='padding:8px;border:1px solid #ddd;'>{a.get('enumerator_id')}</td>
                <td style='padding:8px;border:1px solid #ddd;font-weight:bold;color:{'#b91c1c' if a.get('severity') in ['CRITICAL', 'HIGH'] else '#d97706'};'>{a.get('risk_score')} ({a.get('severity')})</td>
                <td style='padding:8px;border:1px solid #ddd;'>{a.get('primary_reason')}</td>
            </tr>"""
            for a in anomalies[:50]
        ])

        enum_rows = "".join([
            f"""<tr>
                <td style='padding:8px;border:1px solid #ddd;'>{e.get('enumerator_id')}</td>
                <td style='padding:8px;border:1px solid #ddd;'>{e.get('state')} - {e.get('district')}</td>
                <td style='padding:8px;border:1px solid #ddd;'>{e.get('total_records')}</td>
                <td style='padding:8px;border:1px solid #ddd;'>{e.get('employment_rate')}% (Peer: {e.get('peer_employment_rate')}%)</td>
                <td style='padding:8px;border:1px solid #ddd;font-weight:bold;'>z={e.get('peer_deviation_score')} ({e.get('risk_level')})</td>
            </tr>"""
            for e in enumerators[:15]
        ])

        html_content = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>{title}</title>
    <style>
        body {{ font-family: 'Segoe UI', Arial, sans-serif; margin: 40px; color: #1e293b; background: #ffffff; }}
        .header {{ border-bottom: 3px solid #0f3a68; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }}
        .badge {{ background: #0f3a68; color: white; padding: 4px 12px; border-radius: 4px; font-size: 13px; font-weight: bold; }}
        .kpi-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }}
        .kpi-card {{ background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 8px; }}
        .kpi-val {{ font-size: 28px; font-weight: bold; color: #0f3a68; margin-top: 5px; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 35px; font-size: 13px; }}
        th {{ background: #0f3a68; color: white; padding: 10px; text-align: left; }}
        .footer {{ margin-top: 50px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 15px; }}
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1 style="margin:0; color:#0f3a68; font-size:24px;">National Statistical Office (NSO) | MoSPI</h1>
            <h2 style="margin:5px 0 0 0; color:#475569; font-size:18px;">{title}</h2>
        </div>
        <div>
            <span class="badge">CONFIDENTIAL / OFFICIAL AUDIT</span>
            <div style="font-size:12px; color:#64748b; margin-top:5px;">Generated: {datetime.utcnow().strftime('%d-%b-%Y %H:%M UTC')}</div>
        </div>
    </div>

    <div class="kpi-grid">
        <div class="kpi-card">
            <div style="font-size:12px; color:#64748b;">Total Evaluated Records</div>
            <div class="kpi-val">{summary_metrics.get('total_records', 0):,}</div>
        </div>
        <div class="kpi-card">
            <div style="font-size:12px; color:#64748b;">Flagged Inconsistencies</div>
            <div class="kpi-val" style="color:#d97706;">{summary_metrics.get('flagged_records', 0):,}</div>
        </div>
        <div class="kpi-card">
            <div style="font-size:12px; color:#64748b;">High Risk Records</div>
            <div class="kpi-val" style="color:#b91c1c;">{summary_metrics.get('high_risk_records', 0):,}</div>
        </div>
        <div class="kpi-card">
            <div style="font-size:12px; color:#64748b;">Data Quality Index</div>
            <div class="kpi-val" style="color:#059669;">{summary_metrics.get('data_quality_score', 100):.1f}%</div>
        </div>
    </div>

    <h3 style="color:#0f3a68; border-bottom:1px solid #cbd5e1; padding-bottom:5px;">1. Top Priority Flagged Records for Field Verification</h3>
    <table>
        <thead>
            <tr>
                <th>Record ID</th>
                <th>State</th>
                <th>Enumerator</th>
                <th>Risk Score</th>
                <th>Primary Evidence / Contradiction</th>
            </tr>
        </thead>
        <tbody>
            {anomaly_rows if anomaly_rows else "<tr><td colspan='5' style='text-align:center;padding:15px;'>No critical anomalies found.</td></tr>"}
        </tbody>
    </table>

    <h3 style="color:#0f3a68; border-bottom:1px solid #cbd5e1; padding-bottom:5px;">2. Enumerator Peer Comparison & Deviation Summary</h3>
    <table>
        <thead>
            <tr>
                <th>Enumerator ID</th>
                <th>Jurisdiction</th>
                <th>Records</th>
                <th>Employment Ratio (Observed vs Peer)</th>
                <th>Peer Deviation Score</th>
            </tr>
        </thead>
        <tbody>
            {enum_rows if enum_rows else "<tr><td colspan='5' style='text-align:center;padding:15px;'>No significant enumerator deviations.</td></tr>"}
        </tbody>
    </table>

    <div class="footer">
        <p>Intelligent Survey Data Validation Platform | Periodic Labour Force Survey (PLFS) Second Validation Layer | Ministry of Statistics and Programme Implementation</p>
    </div>
</body>
</html>"""

        with open(file_path, "w", encoding="utf-8") as f:
            f.write(html_content)

        return file_path

    def export_csv_anomalies(self, report_id: str, anomalies: List[Dict[str, Any]]) -> str:
        file_name = f"{report_id}.csv"
        file_path = os.path.join(self.reports_dir, file_name)
        df = pd.DataFrame(anomalies)
        df.to_csv(file_path, index=False)
        return file_path

    def export_json_anomalies(self, report_id: str, data: Any) -> str:
        file_name = f"{report_id}.json"
        file_path = os.path.join(self.reports_dir, file_name)
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, default=str)
        return file_path

report_service = ReportService()
