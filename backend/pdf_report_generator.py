"""
===================================================================
 Advanced PDF Report Generator
 Generates professional, data-rich PDF reports for stakeholders
===================================================================
"""

from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak, Image
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY
from datetime import datetime
import io
import matplotlib.pyplot as plt
from matplotlib.figure import Figure
import pandas as pd

class PDFReportGenerator:
    """Generate professional PDF reports with cost analysis and recommendations."""
    
    def __init__(self, filename=None):
        self.filename = filename or f"cloud_optimization_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
        self.styles = getSampleStyleSheet()
        self.story = []
        self.setup_custom_styles()
    
    def setup_custom_styles(self):
        """Define custom paragraph styles."""
        self.styles.add(ParagraphStyle(
            name='CustomTitle',
            parent=self.styles['Heading1'],
            fontSize=28,
            textColor=colors.HexColor('#1e3a5f'),
            spaceAfter=12,
            fontName='Helvetica-Bold',
            alignment=TA_CENTER
        ))
        
        self.styles.add(ParagraphStyle(
            name='CustomHeading',
            parent=self.styles['Heading2'],
            fontSize=14,
            textColor=colors.HexColor('#2d5a8c'),
            spaceAfter=8,
            fontName='Helvetica-Bold',
            spaceBefore=12
        ))
        
        self.styles.add(ParagraphStyle(
            name='HighlightText',
            parent=self.styles['Normal'],
            fontSize=11,
            textColor=colors.HexColor('#111827'),
            alignment=TA_JUSTIFY
        ))
    
    def add_header(self, title, subtitle):
        """Add report header with title and metadata."""
        self.story.append(Spacer(1, 0.3*inch))
        title_para = Paragraph(title, self.styles['CustomTitle'])
        self.story.append(title_para)
        
        if subtitle:
            self.story.append(Paragraph(subtitle, self.styles['Normal']))
        
        # Report metadata
        metadata_text = f"<b>Report Generated:</b> {datetime.now().strftime('%B %d, %Y at %H:%M:%S')}"
        self.story.append(Paragraph(metadata_text, self.styles['Normal']))
        self.story.append(Spacer(1, 0.3*inch))
    
    def add_executive_summary(self, summary_data):
        """Add executive summary section with key metrics."""
        self.story.append(Paragraph("Executive Summary", self.styles['CustomHeading']))
        
        # Key metrics table
        summary_info = [
            ['Metric', 'Current Value', 'Optimized Value', 'Savings'],
            ['Total Monthly Cost', 
             f"${summary_data.get('total_current_cost', 0):,.2f}",
             f"${summary_data.get('optimized_cost', 0):,.2f}",
             f"${summary_data.get('total_potential_savings', 0):,.2f}"],
            ['Resources Analyzed',
             f"{summary_data.get('total_resources', 0)}",
             f"{summary_data.get('total_vms', 0)} VMs",
             f"{summary_data.get('resources_with_recommendations', 0)} optimizable"],
            ['Annual Savings',
             "-",
             "-",
             f"${summary_data.get('total_potential_savings', 0) * 12:,.2f}"],
            ['Savings Percentage',
             "100%",
             f"{100 - summary_data.get('savings_percentage', 0):.1f}%",
             f"{summary_data.get('savings_percentage', 0):.1f}%"],
        ]
        
        summary_table = Table(summary_info, colWidths=[2*inch, 1.5*inch, 1.5*inch, 1.5*inch])
        summary_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2d5a8c')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 11),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#d1d5db')),
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f9fafb')]),
        ]))
        
        self.story.append(summary_table)
        self.story.append(Spacer(1, 0.3*inch))
    
    def add_cost_breakdown(self, breakdown_data):
        """Add cost breakdown by category."""
        self.story.append(Paragraph("Cost Breakdown Analysis", self.styles['CustomHeading']))
        
        if breakdown_data and len(breakdown_data) > 0:
            # Prepare breakdown table
            breakdown_info = [['Category', 'Count', 'Total Cost', 'Avg Cost', 'Potential Savings']]
            
            for category, data in breakdown_data.items():
                breakdown_info.append([
                    category.replace('_', ' ').title(),
                    str(data.get('count', 0)),
                    f"${data.get('total_cost', 0):,.2f}",
                    f"${data.get('avg_cost', 0):,.2f}",
                    f"${data.get('savings', 0):,.2f}",
                ])
            
            breakdown_table = Table(breakdown_info, colWidths=[1.5*inch, 1*inch, 1.5*inch, 1.5*inch, 1.5*inch])
            breakdown_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3b82f6')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e5e7eb')),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 8),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f3f4f6')]),
            ]))
            
            self.story.append(breakdown_table)
        
        self.story.append(Spacer(1, 0.3*inch))
    
    def add_recommendations(self, recommendations, max_items=15):
        """Add top recommendations with ROI and confidence."""
        self.story.append(Paragraph("Optimization Recommendations", self.styles['CustomHeading']))
        
        if recommendations and len(recommendations) > 0:
            rec_info = [['Priority', 'Resource', 'Recommended Action', 'Est. Savings', 'Confidence']]
            
            for idx, rec in enumerate(recommendations[:max_items], 1):
                priority = '🔴 High' if idx <= 5 else ('🟡 Medium' if idx <= 10 else '🟢 Low')
                
                rec_info.append([
                    priority,
                    rec.get('resource_id', 'N/A')[:15],
                    rec.get('action', 'N/A')[:40],
                    f"${rec.get('estimated_savings', 0):,.0f}",
                    f"{rec.get('confidence_score', 0.8):.0%}",
                ])
            
            rec_table = Table(rec_info, colWidths=[1*inch, 1.2*inch, 2.2*inch, 1.2*inch, 1*inch])
            rec_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#10b981')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 9),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e5e7eb')),
                ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                ('FONTSIZE', (0, 1), (-1, -1), 7),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f0fdf4')]),
                ('ALIGN', (3, 1), (3, -1), 'RIGHT'),
                ('ALIGN', (4, 1), (4, -1), 'CENTER'),
            ]))
            
            self.story.append(rec_table)
        
        self.story.append(Spacer(1, 0.3*inch))
    
    def add_methodology(self):
        """Add methodology section explaining the analysis."""
        self.story.append(PageBreak())
        self.story.append(Paragraph("Methodology & Approach", self.styles['CustomHeading']))
        
        methodology_text = """
        This cloud cost optimization analysis employs a multi-faceted approach combining machine learning,
        statistical analysis, and industry best practices:
        <br/><br/>
        <b>Data Analysis:</b> Comprehensive examination of cloud resource utilization patterns including CPU,
        memory, disk, and network metrics across all Azure VMs.
        <br/><br/>
        <b>ML-Based Clustering:</b> K-means clustering identifies resource groups with similar utilization patterns,
        enabling targeted optimization strategies.
        <br/><br/>
        <b>Anomaly Detection:</b> Isolation Forest algorithm detects unusual resource behaviors and cost spikes
        for immediate attention.
        <br/><br/>
        <b>Cost Prediction:</b> Random Forest models predict future costs and identify resources likely to increase spend.
        <br/><br/>
        <b>Recommendations Engine:</b> Rule-based system generates specific, actionable recommendations with estimated ROI
        based on Azure pricing models and industry benchmarks.
        <br/><br/>
        <b>Confidence Scoring:</b> Each recommendation includes a confidence score reflecting model certainty
        and prediction reliability.
        """
        
        self.story.append(Paragraph(methodology_text, self.styles['HighlightText']))
        self.story.append(Spacer(1, 0.2*inch))
    
    def add_key_findings(self, findings):
        """Add key findings and insights."""
        self.story.append(Paragraph("Key Findings & Insights", self.styles['CustomHeading']))
        
        findings_text = "<br/>".join([f"• {finding}" for finding in findings])
        self.story.append(Paragraph(findings_text, self.styles['HighlightText']))
        self.story.append(Spacer(1, 0.2*inch))
    
    def add_risk_assessment(self, risks):
        """Add risk assessment for recommendations."""
        self.story.append(Paragraph("Implementation Risk Assessment", self.styles['CustomHeading']))
        
        risk_info = [['Risk Factor', 'Impact', 'Mitigation Strategy']]
        
        for risk in risks:
            risk_info.append([
                risk.get('factor', 'N/A'),
                risk.get('impact', 'Low'),
                risk.get('mitigation', 'N/A'),
            ])
        
        risk_table = Table(risk_info, colWidths=[1.8*inch, 1.2*inch, 2.5*inch])
        risk_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f59e0b')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#e5e7eb')),
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#fffbeb')]),
        ]))
        
        self.story.append(risk_table)
        self.story.append(Spacer(1, 0.2*inch))
    
    def add_footer(self):
        """Add report footer with disclaimer."""
        self.story.append(Spacer(1, 0.3*inch))
        footer_text = """
        <b>Disclaimer:</b> This report is based on historical cloud usage data and ML-driven analysis.
        Actual savings may vary based on implementation approach, timing, and market conditions.
        Recommendations should be reviewed by cloud architects before implementation.
        """
        self.story.append(Paragraph(footer_text, self.styles['Normal']))
    
    def generate(self, doc_title="Cloud Cost Optimization Report"):
        """Generate and save the PDF report."""
        pdf_buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            pdf_buffer,
            pagesize=letter,
            rightMargin=0.75*inch,
            leftMargin=0.75*inch,
            topMargin=0.75*inch,
            bottomMargin=0.75*inch,
        )
        
        doc.build(self.story)
        pdf_buffer.seek(0)
        return pdf_buffer.getvalue()
