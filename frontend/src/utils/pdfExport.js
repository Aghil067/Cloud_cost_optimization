/**
 * PDF Report Exporter - Generates professional PDF reports from JSON data
 * Uses HTML5 print stylesheet for client-side PDF generation
 */

export function generatePDFReport(reportData) {
  if (!reportData) return;

  // Create a new window for printing
  const printWindow = window.open('', '', 'width=1200,height=800');
  const doc = printWindow.document;

  // Write HTML content
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Cloud Cost Optimization Report</title>
      <style>
        @media print {
          body { margin: 0; padding: 0; }
          .page-break { page-break-after: always; }
          table { page-break-inside: avoid; }
        }
        * {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          background: white;
          color: #111827;
          line-height: 1.6;
          font-size: 11pt;
          padding: 20mm;
        }
        .header {
          text-align: center;
          border-bottom: 3px solid #2d5a8c;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .header h1 {
          font-size: 28pt;
          color: #1e3a5f;
          margin-bottom: 10px;
        }
        .header p {
          color: #666;
          font-size: 12pt;
        }
        .meta {
          font-size: 9pt;
          color: #999;
          margin-top: 10px;
        }
        h2 {
          font-size: 16pt;
          color: #2d5a8c;
          margin-top: 30px;
          margin-bottom: 15px;
          border-left: 4px solid #3b82f6;
          padding-left: 10px;
        }
        h3 {
          font-size: 13pt;
          color: #3b82f6;
          margin-top: 20px;
          margin-bottom: 10px;
        }
        .summary-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 15px;
          margin: 20px 0;
          page-break-inside: avoid;
        }
        .summary-card {
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 15px;
          background: #f9fafb;
        }
        .summary-card label {
          font-size: 10pt;
          color: #666;
          display: block;
          margin-bottom: 5px;
          text-transform: uppercase;
          font-weight: 600;
        }
        .summary-card .value {
          font-size: 18pt;
          font-weight: 700;
          color: #1e3a5f;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
          font-size: 10pt;
        }
        thead {
          background: #2d5a8c;
          color: white;
        }
        th, td {
          padding: 10px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }
        tbody tr:nth-child(odd) {
          background: #f9fafb;
        }
        tbody tr:hover {
          background: #f3f4f6;
        }
        .highlight {
          background: rgba(59, 130, 246, 0.1);
          color: #2563eb;
          font-weight: 600;
        }
        .badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 4px;
          font-size: 9pt;
          font-weight: 600;
        }
        .badge.high { background: #fee2e2; color: #b91c1c; }
        .badge.medium { background: #fef3c7; color: #b45309; }
        .badge.low { background: #dcfce7; color: #15803d; }
        .findings {
          background: #eff6ff;
          border-left: 4px solid #0ea5e9;
          padding: 15px;
          margin: 15px 0;
          page-break-inside: avoid;
        }
        .findings ul {
          margin-left: 20px;
        }
        .findings li {
          margin: 8px 0;
        }
        .risk-table {
          margin: 15px 0;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          font-size: 9pt;
          color: #666;
          page-break-inside: avoid;
        }
        @page {
          size: A4;
          margin: 10mm;
        }
        .currency {
          color: #10b981;
          font-weight: 600;
        }
        .print-button {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 10px 20px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-weight: 600;
          font-size: 12pt;
          z-index: 1000;
        }
        .print-button:hover {
          background: #2563eb;
        }
        @media print {
          .print-button { display: none; }
        }
      </style>
    </head>
    <body>
      <button class="print-button" onclick="window.print();">Print / Save PDF</button>

      <div class="header">
        <h1>${reportData.title}</h1>
        <p>Comprehensive Azure Cloud Cost Analysis & Optimization Recommendations</p>
        <div class="meta">
          <strong>Report Generated:</strong> ${new Date(reportData.generated_at).toLocaleString()}<br>
          <strong>Resources Analyzed:</strong> ${reportData.dataset.total_resources}
        </div>
      </div>

      <h2>Executive Summary</h2>
      <div class="summary-grid">
        <div class="summary-card">
          <label>Current Monthly Cost</label>
          <div class="value currency">$${reportData.summary.current_monthly_cost.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
        <div class="summary-card">
          <label>Optimized Monthly Cost</label>
          <div class="value currency">$${reportData.summary.optimized_monthly_cost.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
        <div class="summary-card">
          <label>Monthly Savings</label>
          <div class="value" style="color: #10b981;">$${reportData.summary.monthly_savings.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
        <div class="summary-card">
          <label>Annual Savings</label>
          <div class="value" style="color: #10b981;">$${reportData.summary.annual_savings.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
        <div class="summary-card">
          <label>Savings Percentage</label>
          <div class="value" style="color: #10b981;">${reportData.summary.savings_percentage.toFixed(1)}%</div>
        </div>
        <div class="summary-card">
          <label>Resources with Recommendations</label>
          <div class="value" style="color: #3b82f6;">${reportData.recommendations.filter((r, i, a) => a.findIndex(t => t.resource_id === r.resource_id) === i).length}</div>
        </div>
      </div>

      <h2>Cost Breakdown by Behavior</h2>
      <table>
        <thead>
          <tr>
            <th>Behavior Type</th>
            <th style="text-align: right;">Count</th>
            <th style="text-align: right;">Total Cost</th>
            <th style="text-align: right;">Avg Cost</th>
            <th style="text-align: right;">Savings Potential</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(reportData.behavior_breakdown).map(([behavior, data]) => `
            <tr>
              <td><strong>${behavior.replace(/_/g, ' ').toUpperCase()}</strong></td>
              <td style="text-align: right;">${data.count}</td>
              <td style="text-align: right;" class="currency">$${data.total_cost.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
              <td style="text-align: right;">$${data.avg_cost.toLocaleString(undefined, { maximumFractionDigits: 4 })}</td>
              <td style="text-align: right;" class="currency">$${data.savings_potential.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <h2>Top Recommendations (Priority Order)</h2>
      <table>
        <thead>
          <tr>
            <th>Resource ID</th>
            <th>Action</th>
            <th>Monthly Savings</th>
            <th>ROI (Months)</th>
            <th>Confidence</th>
            <th>Priority</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.recommendations.slice(0, 15).map(rec => `
            <tr>
              <td><strong>${rec.resource_id}</strong></td>
              <td style="font-size: 9pt;">${rec.action}</td>
              <td style="text-align: right;" class="currency">$${rec.estimated_monthly_savings.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
              <td style="text-align: right;">${rec.roi_payback_months ? rec.roi_payback_months + ' mo' : 'N/A'}</td>
              <td style="text-align: right;">${(rec.confidence_score * 100).toFixed(0)}%</td>
              <td><span class="badge ${rec.priority.toLowerCase()}">${rec.priority.toUpperCase()}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="findings">
        <h3>Key Findings</h3>
        <ul>
          ${reportData.key_findings.map(finding => `<li>${finding}</li>`).join('')}
        </ul>
      </div>

      <div class="page-break"></div>

      <h2>Methodology & Approach</h2>
      <p>This analysis employs a multi-faceted approach combining machine learning, statistical analysis, and industry best practices:</p>
      <ul style="margin-left: 20px; margin-top: 10px;">
        <li><strong>Data Analysis:</strong> ${reportData.methodology.data_analysis}</li>
        <li><strong>ML-Based Clustering:</strong> ${reportData.methodology.ml_clustering}</li>
        <li><strong>Anomaly Detection:</strong> ${reportData.methodology.anomaly_detection}</li>
        <li><strong>Cost Prediction:</strong> ${reportData.methodology.cost_prediction}</li>
        <li><strong>Recommendations Engine:</strong> ${reportData.methodology.recommendations}</li>
      </ul>

      <h2>Implementation Risk Assessment</h2>
      <table class="risk-table">
        <thead>
          <tr>
            <th>Risk Factor</th>
            <th>Impact</th>
            <th>Mitigation Strategy</th>
          </tr>
        </thead>
        <tbody>
          ${reportData.risk_assessment.map(risk => `
            <tr>
              <td><strong>${risk.factor}</strong></td>
              <td><span class="badge ${risk.impact.toLowerCase()}">${risk.impact}</span></td>
              <td>${risk.mitigation}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        <p><strong>Disclaimer:</strong> This report is based on historical cloud usage data and ML-driven analysis. Actual savings may vary based on implementation approach, timing, and market conditions. Recommendations should be reviewed by cloud architects before implementation.</p>
        <p style="margin-top: 15px;">For questions or to discuss implementation strategies, contact your cloud optimization team.</p>
      </div>
    </body>
    </html>
  `;

  doc.write(htmlContent);
  doc.close();

  // Auto-focus and prepare for printing
  printWindow.focus();
  printWindow.onload = function() {
    printWindow.print();
  };
}

export default generatePDFReport;
