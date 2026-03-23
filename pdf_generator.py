from fpdf import FPDF
import os
import json

def generate_leave_approval_pdf(leave, owner, settings):
    """
    Generates a formal leave approval slip matching the BITS Pilani format using fpdf.
    Uses dynamic settings for wardens and signatures.
    Returns the raw PDF bytes.
    """
    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)
    
    # Header
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "BIRLA INSTITUTE OF TECHNOLOGY & SCIENCE, PILANI (PILANI CAMPUS)", ln=True, align="C")
    
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 6, "Student Welfare Division (SWD)", ln=True, align="C")
    
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 10, "Leave Approval Slip", ln=True, align="C")
    
    pdf.ln(15)
    
    # Find warden name from settings
    warden_name = "Warden"
    warden_signature = ""
    hostels_setting = settings.get("hostels", [])
    if isinstance(hostels_setting, str):
        try:
            hostels_setting = json.loads(hostels_setting)
        except:
            hostels_setting = []
            
    for h in hostels_setting:
        if h.get("name") == leave.hostel:
            warden_name = h.get("warden_name", warden_name)
            warden_signature = h.get("signature", "")
            break

    details = [
        ("IDNO", owner.id_no if owner.id_no else "N/A"),
        ("Name", owner.name.upper() if owner.name else "N/A"),
        ("Contact No.", getattr(owner, 'contact_no', '9461207200')), 
        ("Hostel", leave.hostel),
        ("Room No.", leave.room_no if leave.room_no else "N/A"),
        ("Warden Name", warden_name), 
        ("Departure Date", leave.departure_date.strftime("%d-%b-%Y")),
        ("Return Date", leave.return_date.strftime("%d-%b-%Y")),
        ("Approval Status", leave.status)
    ]
    
    for label, value in details:
        pdf.set_x(50)
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(40, 8, label)
        
        if label == "Approval Status":
            if value.lower() == "approved":
                pdf.set_text_color(0, 150, 0) # Green
            elif value.lower() in ("not approved", "rejected"):
                pdf.set_text_color(255, 0, 0)
            else:
                pdf.set_text_color(255, 165, 0)
            pdf.set_font("Helvetica", "B", 11)
            pdf.cell(50, 8, value)
            pdf.set_text_color(0, 0, 0) # reset to black
        else:
            pdf.set_font("Helvetica", "", 11)
            pdf.cell(50, 8, str(value))
        
        pdf.ln(8)
        
    pdf.ln(15)
    
    # Signatures
    pdf.set_y(pdf.get_y() + 10)
    
    # Hostel Warden Signature on Left
    if warden_signature and os.path.exists(warden_signature):
        pdf.image(warden_signature, x=30, y=pdf.get_y()-10, w=30)
    pdf.set_x(30)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(50, 5, f"({warden_name})", ln=False, align="C")
    
    # Chief Warden Signature on Right
    sig_x = 130
    cw_sig = settings.get("chief_warden_signature", "")
    if cw_sig and os.path.exists(cw_sig):
        pdf.image(cw_sig, x=sig_x+10, y=pdf.get_y()-10, w=30)
        
    pdf.set_x(sig_x)
    cw_name = settings.get("chief_warden_name", "Chief Warden")
    pdf.cell(50, 5, f"({cw_name})", ln=True, align="C")
    
    # Subtitles
    pdf.set_x(30)
    pdf.cell(50, 5, "Hostel Warden", ln=False, align="C")
    
    pdf.set_x(sig_x)
    pdf.cell(50, 5, "Chief Warden", ln=True, align="C")
    
    # Blue Stamps
    pdf.set_text_color(0, 0, 128)
    pdf.set_font("Helvetica", "BI", 10)
    pdf.set_x(sig_x)
    pdf.cell(50, 5, "CHIEF WARDEN", ln=True, align="C")
    
    pdf.set_font("Helvetica", "B", 8)
    pdf.set_x(sig_x)
    pdf.cell(50, 4, "Birla Institute of Technology & Science", ln=True, align="C")
    
    pdf.set_font("Helvetica", "B", 9)
    pdf.set_x(sig_x)
    pdf.cell(50, 5, "PILANI (Rajasthan)", ln=True, align="C")
    
    return bytes(pdf.output())
