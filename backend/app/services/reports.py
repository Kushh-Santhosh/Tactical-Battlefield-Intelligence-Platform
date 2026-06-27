import csv
import json
import io
from datetime import datetime
from typing import List
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from app.db.models import DetectionLog, EventLog

def generate_csv_report(db: Session) -> str:
    """Generates a CSV report summarizing all logged detections."""
    logs = db.query(DetectionLog).order_by(DetectionLog.timestamp.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow([
        "Log ID", "Timestamp", "Tracking ID", "Vehicle Type", 
        "Confidence", "Orientation", "Heading (deg)", 
        "Speed (km/h)", "Distance (m)", "Sensor Source"
    ])
    
    for log in logs:
        writer.writerow([
            log.id,
            log.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            log.tracking_id,
            log.vehicle_type,
            log.confidence,
            log.orientation,
            log.heading,
            log.speed,
            log.distance,
            log.sensor_source
        ])
        
    return output.getvalue()

def generate_json_report(db: Session) -> str:
    """Generates a JSON dump of detections and system event logs."""
    detections = db.query(DetectionLog).order_by(DetectionLog.timestamp.desc()).all()
    events = db.query(EventLog).order_by(EventLog.timestamp.desc()).all()
    
    data = {
        "report_metadata": {
            "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
            "total_detections_logged": len(detections),
            "total_events_logged": len(events)
        },
        "detections": [
            {
                "id": d.id,
                "timestamp": d.timestamp.isoformat(),
                "tracking_id": d.tracking_id,
                "vehicle_type": d.vehicle_type,
                "confidence": d.confidence,
                "orientation": d.orientation,
                "heading": d.heading,
                "speed": d.speed,
                "distance": d.distance,
                "bbox": d.bbox,
                "explainability": d.explainability,
                "sensor_source": d.sensor_source
            } for d in detections
        ],
        "events": [
            {
                "id": e.id,
                "timestamp": e.timestamp.isoformat(),
                "event_type": e.event_type,
                "message": e.message,
                "details": e.details
            } for e in events
        ]
    }
    
    return json.dumps(data, indent=2)

def generate_pdf_report(db: Session) -> bytes:
    """Generates a highly-stylized PDF report of battlefield intelligence findings."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=letter,
        rightMargin=36, 
        leftMargin=36, 
        topMargin=36, 
        bottomMargin=36
    )
    
    styles = getSampleStyleSheet()
    
    # Custom tactical styles
    title_style = ParagraphStyle(
        name='TacticalTitle',
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#0d5c3a'), # dark military green
        spaceAfter=12
    )
    
    subtitle_style = ParagraphStyle(
        name='TacticalSubtitle',
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#4b5563'),
        spaceAfter=20
    )
    
    section_style = ParagraphStyle(
        name='TacticalSection',
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#111827'),
        spaceBefore=15,
        spaceAfter=8,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        name='TacticalBody',
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor('#1f2937')
    )

    header_style = ParagraphStyle(
        name='TableHeader',
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=11,
        textColor=colors.white
    )
    
    story = []
    
    # Header Banner
    story.append(Paragraph("AI BATTLEFIELD VEHICLE RECOGNITION REPORT", title_style))
    story.append(Paragraph(
        f"GEN-TIME: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')} | OPERATIONAL STATUS: NOMINAL | SECURITY LEVEL: DECLASSIFIED DEMO", 
        subtitle_style
    ))
    story.append(Spacer(1, 10))
    
    # Summary Cards
    detections = db.query(DetectionLog).order_by(DetectionLog.timestamp.desc()).all()
    unique_targets = len(set(d.tracking_id for d in detections))
    avg_conf = sum(d.confidence for d in detections) / len(detections) if detections else 0.0
    
    summary_text = (
        f"<b>Telemetry Summary:</b> This report compile analytics logged from the vehicle recognition engine.<br/>"
        f"• Total Logged Incidents: {len(detections)}<br/>"
        f"• Unique Verified Vehicle Tracks: {unique_targets}<br/>"
        f"• Mean Detection Confidence: {avg_conf:.2%}<br/>"
    )
    story.append(Paragraph(summary_text, body_style))
    story.append(Spacer(1, 15))
    
    # Detections table
    story.append(Paragraph("Tactical Target Log (Recent Detections)", section_style))
    
    table_data = [[
        Paragraph("TIME", header_style),
        Paragraph("ID", header_style),
        Paragraph("TYPE", header_style),
        Paragraph("CONF", header_style),
        Paragraph("SPEED", header_style),
        Paragraph("DIST", header_style),
        Paragraph("HEADING", header_style)
    ]]
    
    # Limit table rows to avoid massive page count in simulation
    display_detections = detections[:25]
    for d in display_detections:
        table_data.append([
            Paragraph(d.timestamp.strftime("%H:%M:%S"), body_style),
            Paragraph(f"#{d.tracking_id}", body_style),
            Paragraph(d.vehicle_type, body_style),
            Paragraph(f"{d.confidence:.1%}", body_style),
            Paragraph(f"{d.speed} km/h", body_style),
            Paragraph(f"{d.distance} m", body_style),
            Paragraph(f"{d.heading}°", body_style)
        ])
        
    t = Table(table_data, colWidths=[65, 45, 140, 50, 65, 65, 65])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0f2c1d')), # green grid header
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
        ('TOPPADDING', (0, 0), (-1, 0), 6),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#d1d5db')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#f9fafb'), colors.white]),
        ('TOPPADDING', (0, 1), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 1), (-1, -1), 4),
    ]))
    
    story.append(t)
    story.append(Spacer(1, 15))
    
    # Events table
    story.append(Paragraph("System Event History", section_style))
    events = db.query(EventLog).order_by(EventLog.timestamp.desc()).limit(15).all()
    
    event_data = [[
        Paragraph("TIMESTAMP", header_style),
        Paragraph("TYPE", header_style),
        Paragraph("MESSAGE", header_style)
    ]]
    
    for e in events:
        event_data.append([
            Paragraph(e.timestamp.strftime("%Y-%m-%d %H:%M:%S"), body_style),
            Paragraph(e.event_type, body_style),
            Paragraph(e.message, body_style)
        ])
        
    et = Table(event_data, colWidths=[120, 80, 300])
    et.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#374151')), # slate grid header
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e5e7eb')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor('#f9fafb'), colors.white]),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    
    story.append(et)
    
    # Build Document
    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
