from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
from database import init_db, get_db_session
from models import Ticket, TicketRemark, Notification
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database on startup
    await init_db()
    yield
    # Cleanup on shutdown (if needed)

app = FastAPI(
    title="AgriStack Ticketing API",
    description="Backend API for AgriStack Ticketing System",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "AgriStack Ticketing API is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "API is running"}

@app.post("/api/tickets")
async def create_ticket(ticket_data: dict):
    """Create a new ticket"""
    session = get_db_session()
    try:
        # Validate required fields
        required_fields = ['issueType', 'description', 'state', 'district', 'contactNumber']
        for field in required_fields:
            if field not in ticket_data or not ticket_data[field]:
                raise HTTPException(status_code=400, detail=f'{field} is required')
        
        # Generate ticket ID
        ticket_id = f"TKT-{int(datetime.now().timestamp() * 1000)}"
        
        # Create ticket
        ticket = Ticket(
            id=ticket_id,
            issue_type=ticket_data['issueType'],
            description=ticket_data['description'],
            location=ticket_data.get('location', ''),
            state=ticket_data['state'],
            district=ticket_data['district'],
            contact_number=ticket_data['contactNumber'],
            status="open",
            assigned_to="district"
        )
        
        session.add(ticket)
        session.commit()
        session.refresh(ticket)
        
        return {
            "success": True,
            "message": "Ticket created successfully",
            "ticket": {
                "id": ticket.id,
                "issueType": ticket.issue_type,
                "description": ticket.description,
                "location": ticket.location,
                "state": ticket.state,
                "district": ticket.district,
                "contactNumber": ticket.contact_number,
                "status": ticket.status,
                "assignedTo": ticket.assigned_to,
                "createdAt": ticket.created_at.isoformat(),
                "remarks": []
            }
        }
    
    except Exception as e:
        session.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()

@app.get("/api/tickets")
async def get_tickets(role: str = None, state: str = None, district: str = None):
    """Get tickets with optional filtering"""
    session = get_db_session()
    try:
        query = session.query(Ticket)
        
        if role:
            query = query.filter(Ticket.assigned_to == role)
        if state:
            query = query.filter(Ticket.state == state)
        if district:
            query = query.filter(Ticket.district == district)
        
        tickets = query.order_by(Ticket.created_at.desc()).all()
        
        result = []
        for ticket in tickets:
            remarks = session.query(TicketRemark).filter(TicketRemark.ticket_id == ticket.id).all()
            result.append({
                "id": ticket.id,
                "issueType": ticket.issue_type,
                "description": ticket.description,
                "location": ticket.location,
                "state": ticket.state,
                "district": ticket.district,
                "contactNumber": ticket.contact_number,
                "status": ticket.status,
                "assignedTo": ticket.assigned_to,
                "createdAt": ticket.created_at.isoformat(),
                "remarks": [
                    {
                        "by": remark.by,
                        "text": remark.text,
                        "timestamp": remark.timestamp.isoformat()
                    }
                    for remark in remarks
                ]
            })
        
        return {"success": True, "tickets": result}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()

@app.put("/api/tickets/resolve")
async def resolve_ticket(request: dict):
    """Resolve a ticket"""
    session = get_db_session()
    try:
        ticket_id = request.get('ticketId')
        remarks = request.get('remarks')
        resolved_by = request.get('resolvedBy')
        
        if not all([ticket_id, remarks, resolved_by]):
            raise HTTPException(status_code=400, detail='Missing required fields')
        
        ticket = session.query(Ticket).filter(Ticket.id == ticket_id).first()
        if not ticket:
            raise HTTPException(status_code=404, detail="Ticket not found")
        
        # Update ticket status
        ticket.status = "resolved"
        ticket.updated_at = datetime.utcnow()
        
        # Add remark
        remark = TicketRemark(
            ticket_id=ticket_id,
            by=resolved_by,
            text=remarks,
            timestamp=datetime.utcnow()
        )
        session.add(remark)
        
        # Create notifications
        timestamp = int(datetime.now().timestamp() * 1000)
        notification_message = f"Ticket {ticket_id} has been resolved by {resolved_by}"
        
        # Always notify surveyor
        surveyor_notification = Notification(
            id=f"notif-surveyor-{timestamp}",
            ticket_id=ticket_id,
            message=notification_message,
            notification_type="resolved",
            resolved_by=resolved_by,
            target_role="surveyor"
        )
        session.add(surveyor_notification)
        
        session.commit()
        
        return {"success": True, "message": "Ticket resolved successfully"}
    
    except Exception as e:
        session.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()

@app.put("/api/tickets/escalate")
async def escalate_ticket(request: dict):
    """Escalate a ticket"""
    session = get_db_session()
    try:
        ticket_id = request.get('ticketId')
        remarks = request.get('remarks')
        escalated_by = request.get('escalatedBy')
        
        if not all([ticket_id, remarks, escalated_by]):
            raise HTTPException(status_code=400, detail='Missing required fields')
        
        ticket = session.query(Ticket).filter(Ticket.id == ticket_id).first()
        if not ticket:
            raise HTTPException(status_code=404, detail="Ticket not found")
        
        # Determine next level
        current_level = ticket.assigned_to
        if current_level == "district":
            next_level = "state"
        elif current_level == "state":
            next_level = "central"
        else:
            raise HTTPException(status_code=400, detail="Cannot escalate further")
        
        # Update ticket
        ticket.assigned_to = next_level
        ticket.status = "escalated"
        ticket.updated_at = datetime.utcnow()
        
        # Add remark
        remark = TicketRemark(
            ticket_id=ticket_id,
            by=escalated_by,
            text=remarks,
            timestamp=datetime.utcnow()
        )
        session.add(remark)
        
        session.commit()
        
        return {"success": True, "message": f"Ticket escalated to {next_level} level"}
    
    except Exception as e:
        session.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()

@app.get("/api/notifications")
async def get_notifications(role: str):
    """Get notifications for a role"""
    session = get_db_session()
    try:
        notifications = session.query(Notification).filter(
            Notification.target_role == role
        ).order_by(Notification.timestamp.desc()).all()
        
        result = []
        for notif in notifications:
            ticket = session.query(Ticket).filter(Ticket.id == notif.ticket_id).first()
            result.append({
                "id": notif.id,
                "ticketId": notif.ticket_id,
                "message": notif.message,
                "type": notif.notification_type,
                "resolvedBy": notif.resolved_by,
                "timestamp": notif.timestamp.isoformat(),
                "ticket": {
                    "id": ticket.id,
                    "issueType": ticket.issue_type,
                    "description": ticket.description,
                    "state": ticket.state,
                    "district": ticket.district
                } if ticket else None
            })
        
        return {"success": True, "notifications": result}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)