#!/usr/bin/env python3

import json
import psycopg
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost/agristack_tickets")

app = FastAPI(title="AgriStack Ticketing API")

# Configure CORS for React app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db_connection():
    """Get database connection"""
    return psycopg.connect(DATABASE_URL)

def init_database():
    """Initialize database tables and sample data"""
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                # Create tables
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS tickets (
                        id VARCHAR(50) PRIMARY KEY,
                        issue_type VARCHAR(50) NOT NULL,
                        description TEXT NOT NULL,
                        location VARCHAR(200),
                        state VARCHAR(100) NOT NULL,
                        district VARCHAR(100) NOT NULL,
                        contact_number VARCHAR(15) NOT NULL,
                        status VARCHAR(20) DEFAULT 'open',
                        assigned_to VARCHAR(20) DEFAULT 'district',
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS ticket_remarks (
                        id VARCHAR(50) PRIMARY KEY,
                        ticket_id VARCHAR(50) REFERENCES tickets(id),
                        by_user VARCHAR(100) NOT NULL,
                        text TEXT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS notifications (
                        id VARCHAR(50) PRIMARY KEY,
                        ticket_id VARCHAR(50) REFERENCES tickets(id),
                        message VARCHAR(500) NOT NULL,
                        notification_type VARCHAR(20) NOT NULL,
                        resolved_by VARCHAR(100),
                        target_role VARCHAR(20) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        is_read BOOLEAN DEFAULT FALSE
                    )
                """)
                
                # Check if we have sample data
                cur.execute("SELECT COUNT(*) FROM tickets")
                count = cur.fetchone()[0]
                
                if count == 0:
                    print("🚀 Creating sample data...")
                    # Add sample data
                    sample_tickets = [
                        ('TKT-1738334400000', 'app', 'App is crashing when trying to submit survey data. Error occurs after filling all fields and clicking submit button.', 'Rajpur Village', 'Maharashtra', 'Pune', '9876543210', 'open', 'district'),
                        ('TKT-1738330800000', 'crop', 'Unable to identify crop type correctly. The system is showing wrong crop classification for wheat fields.', 'Khandala', 'Maharashtra', 'Satara', '9876543211', 'escalated', 'state'),
                        ('TKT-1738327200000', 'survey', 'GPS coordinates are not accurate. There is a 50-meter deviation in land boundary mapping.', 'Nashik', 'Gujarat', 'Ahmedabad', '9876543212', 'escalated', 'central')
                    ]
                    
                    for ticket in sample_tickets:
                        cur.execute("""
                            INSERT INTO tickets (id, issue_type, description, location, state, district, contact_number, status, assigned_to)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """, ticket)
                    
                    # Add sample remarks
                    remarks = [
                        ('remark-1', 'TKT-1738330800000', 'District Officer', 'This issue requires state-level intervention. The crop classification algorithm needs to be reviewed.'),
                        ('remark-2', 'TKT-1738327200000', 'District Officer', 'GPS calibration issue detected. Escalating to state level.'),
                        ('remark-3', 'TKT-1738327200000', 'State Officer', 'This is a system-wide GPS issue affecting multiple districts. Escalating to central team for immediate action.')
                    ]
                    
                    for remark in remarks:
                        cur.execute("""
                            INSERT INTO ticket_remarks (id, ticket_id, by_user, text)
                            VALUES (%s, %s, %s, %s)
                        """, remark)
                    
                    conn.commit()
                    print("✅ Sample data created!")
                else:
                    print(f"✅ Database already has {count} tickets")
        
        print("✅ Database initialized successfully!")
        
    except Exception as e:
        print(f"❌ Database initialization failed: {e}")
        print("💡 Make sure PostgreSQL is running and database 'agristack_tickets' exists")
        print("   Run: createdb agristack_tickets")

@app.get("/")
async def root():
    return {"message": "AgriStack Ticketing API is running!", "status": "healthy"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "API is running"}

@app.post("/api/tickets")
async def create_ticket(ticket_data: dict):
    """Create a new ticket"""
    try:
        # Validate required fields
        required_fields = ['issueType', 'description', 'state', 'district', 'contactNumber']
        for field in required_fields:
            if field not in ticket_data or not ticket_data[field]:
                raise HTTPException(status_code=400, detail=f'{field} is required')
        
        # Generate ticket ID
        ticket_id = f"TKT-{int(datetime.now().timestamp() * 1000)}"
        
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO tickets (id, issue_type, description, location, state, district, contact_number, status, assigned_to)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING id, created_at
                """, (
                    ticket_id,
                    ticket_data['issueType'],
                    ticket_data['description'],
                    ticket_data.get('location', ''),
                    ticket_data['state'],
                    ticket_data['district'],
                    ticket_data['contactNumber'],
                    'open',
                    'district'
                ))
                
                result = cur.fetchone()
                conn.commit()
                
                return {
                    "success": True,
                    "message": "Ticket created successfully",
                    "ticket": {
                        "id": result[0],
                        "issueType": ticket_data['issueType'],
                        "description": ticket_data['description'],
                        "location": ticket_data.get('location', ''),
                        "state": ticket_data['state'],
                        "district": ticket_data['district'],
                        "contactNumber": ticket_data['contactNumber'],
                        "status": "open",
                        "assignedTo": "district",
                        "createdAt": result[1].isoformat(),
                        "remarks": []
                    }
                }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/tickets")
async def get_tickets(role: str = None, state: str = None, district: str = None):
    """Get tickets with optional filtering"""
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                query = "SELECT * FROM tickets WHERE 1=1"
                params = []
                
                if role:
                    query += " AND assigned_to = %s"
                    params.append(role)
                if state:
                    query += " AND state = %s"
                    params.append(state)
                if district:
                    query += " AND district = %s"
                    params.append(district)
                
                query += " ORDER BY created_at DESC"
                
                cur.execute(query, params)
                tickets = cur.fetchall()
                
                # Get column names
                columns = [desc[0] for desc in cur.description]
                
                result = []
                for ticket_row in tickets:
                    ticket = dict(zip(columns, ticket_row))
                    
                    # Get remarks for this ticket
                    cur.execute("""
                        SELECT by_user, text, created_at 
                        FROM ticket_remarks 
                        WHERE ticket_id = %s 
                        ORDER BY created_at
                    """, (ticket['id'],))
                    remarks = cur.fetchall()
                    
                    result.append({
                        "id": ticket['id'],
                        "issueType": ticket['issue_type'],
                        "description": ticket['description'],
                        "location": ticket['location'],
                        "state": ticket['state'],
                        "district": ticket['district'],
                        "contactNumber": ticket['contact_number'],
                        "status": ticket['status'],
                        "assignedTo": ticket['assigned_to'],
                        "createdAt": ticket['created_at'].isoformat(),
                        "remarks": [
                            {
                                "by": remark[0],
                                "text": remark[1],
                                "timestamp": remark[2].isoformat()
                            }
                            for remark in remarks
                        ]
                    })
                
                return {"success": True, "tickets": result}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/tickets/resolve")
async def resolve_ticket(request: dict):
    """Resolve a ticket"""
    try:
        ticket_id = request.get('ticketId')
        remarks = request.get('remarks')
        resolved_by = request.get('resolvedBy')
        
        if not all([ticket_id, remarks, resolved_by]):
            raise HTTPException(status_code=400, detail='Missing required fields')
        
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                # Update ticket status
                cur.execute("""
                    UPDATE tickets 
                    SET status = 'resolved', updated_at = CURRENT_TIMESTAMP
                    WHERE id = %s
                """, (ticket_id,))
                
                if cur.rowcount == 0:
                    raise HTTPException(status_code=404, detail="Ticket not found")
                
                # Add remark
                remark_id = f"remark-{int(datetime.now().timestamp() * 1000)}"
                cur.execute("""
                    INSERT INTO ticket_remarks (id, ticket_id, by_user, text)
                    VALUES (%s, %s, %s, %s)
                """, (remark_id, ticket_id, resolved_by, remarks))
                
                # Create notification
                notif_id = f"notif-surveyor-{int(datetime.now().timestamp() * 1000)}"
                cur.execute("""
                    INSERT INTO notifications (id, ticket_id, message, notification_type, resolved_by, target_role)
                    VALUES (%s, %s, %s, %s, %s, %s)
                """, (
                    notif_id,
                    ticket_id,
                    f"Ticket {ticket_id} has been resolved by {resolved_by}",
                    "resolved",
                    resolved_by,
                    "surveyor"
                ))
                
                conn.commit()
                
                return {"success": True, "message": "Ticket resolved successfully"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/tickets/escalate")
async def escalate_ticket(request: dict):
    """Escalate a ticket"""
    try:
        ticket_id = request.get('ticketId')
        remarks = request.get('remarks')
        escalated_by = request.get('escalatedBy')
        
        if not all([ticket_id, remarks, escalated_by]):
            raise HTTPException(status_code=400, detail='Missing required fields')
        
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                # Get current ticket
                cur.execute("SELECT assigned_to FROM tickets WHERE id = %s", (ticket_id,))
                result = cur.fetchone()
                if not result:
                    raise HTTPException(status_code=404, detail="Ticket not found")
                
                current_level = result[0]
                
                # Determine next level
                if current_level == "district":
                    next_level = "state"
                elif current_level == "state":
                    next_level = "central"
                else:
                    raise HTTPException(status_code=400, detail="Cannot escalate further")
                
                # Update ticket
                cur.execute("""
                    UPDATE tickets 
                    SET assigned_to = %s, status = 'escalated', updated_at = CURRENT_TIMESTAMP
                    WHERE id = %s
                """, (next_level, ticket_id))
                
                # Add remark
                remark_id = f"remark-{int(datetime.now().timestamp() * 1000)}"
                cur.execute("""
                    INSERT INTO ticket_remarks (id, ticket_id, by_user, text)
                    VALUES (%s, %s, %s, %s)
                """, (remark_id, ticket_id, escalated_by, remarks))
                
                conn.commit()
                
                return {"success": True, "message": f"Ticket escalated to {next_level} level"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/notifications")
async def get_notifications(role: str):
    """Get notifications for a role"""
    try:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    SELECT n.*, t.issue_type, t.description, t.state, t.district
                    FROM notifications n
                    JOIN tickets t ON n.ticket_id = t.id
                    WHERE n.target_role = %s
                    ORDER BY n.created_at DESC
                """, (role,))
                
                notifications = cur.fetchall()
                columns = [desc[0] for desc in cur.description]
                
                result = []
                for notif_row in notifications:
                    notif = dict(zip(columns, notif_row))
                    result.append({
                        "id": notif['id'],
                        "ticketId": notif['ticket_id'],
                        "message": notif['message'],
                        "type": notif['notification_type'],
                        "resolvedBy": notif['resolved_by'],
                        "timestamp": notif['created_at'].isoformat(),
                        "ticket": {
                            "id": notif['ticket_id'],
                            "issueType": notif['issue_type'],
                            "description": notif['description'],
                            "state": notif['state'],
                            "district": notif['district']
                        }
                    })
                
                return {"success": True, "notifications": result}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Initialize database when the module is imported
print("🎯 AgriStack Ticketing API starting...")
init_database()

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting API server on http://localhost:8000")
    print("📝 API Documentation: http://localhost:8000/docs")
    print("⚡ Ready for your React app!")
    uvicorn.run("api_main:app", host="0.0.0.0", port=8000, reload=True)