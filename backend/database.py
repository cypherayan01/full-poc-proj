from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost/agristack_tickets")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db_session():
    """Get database session"""
    return SessionLocal()

async def init_db():
    """Initialize database tables"""
    from models import Ticket, TicketRemark, Notification
    Base.metadata.create_all(bind=engine)
    
    # Add sample data if none exists
    session = get_db_session()
    try:
        if session.query(Ticket).first() is None:
            await create_sample_data(session)
    finally:
        session.close()

async def create_sample_data(session):
    """Create sample data"""
    from models import Ticket, TicketRemark
    from datetime import datetime, timedelta
    
    # Sample tickets
    tickets = [
        Ticket(
            id='TKT-1738334400000',
            issue_type='app',
            description='App is crashing when trying to submit survey data. Error occurs after filling all fields and clicking submit button.',
            location='Rajpur Village',
            state='Maharashtra',
            district='Pune',
            contact_number='9876543210',
            status='open',
            assigned_to='district',
            created_at=datetime.utcnow() - timedelta(hours=2)
        ),
        Ticket(
            id='TKT-1738330800000',
            issue_type='crop',
            description='Unable to identify crop type correctly. The system is showing wrong crop classification for wheat fields.',
            location='Khandala',
            state='Maharashtra',
            district='Satara',
            contact_number='9876543211',
            status='escalated',
            assigned_to='state',
            created_at=datetime.utcnow() - timedelta(hours=5)
        ),
        Ticket(
            id='TKT-1738327200000',
            issue_type='survey',
            description='GPS coordinates are not accurate. There is a 50-meter deviation in land boundary mapping.',
            location='Nashik',
            state='Gujarat',
            district='Ahmedabad',
            contact_number='9876543212',
            status='escalated',
            assigned_to='central',
            created_at=datetime.utcnow() - timedelta(hours=24)
        )
    ]
    
    for ticket in tickets:
        session.add(ticket)
    
    # Sample remarks
    remarks = [
        TicketRemark(
            ticket_id='TKT-1738330800000',
            by='District Officer',
            text='This issue requires state-level intervention. The crop classification algorithm needs to be reviewed.',
            timestamp=datetime.utcnow() - timedelta(hours=3)
        ),
        TicketRemark(
            ticket_id='TKT-1738327200000',
            by='District Officer',
            text='GPS calibration issue detected. Escalating to state level.',
            timestamp=datetime.utcnow() - timedelta(hours=20)
        ),
        TicketRemark(
            ticket_id='TKT-1738327200000',
            by='State Officer',
            text='This is a system-wide GPS issue affecting multiple districts. Escalating to central team for immediate action.',
            timestamp=datetime.utcnow() - timedelta(hours=12)
        )
    ]
    
    for remark in remarks:
        session.add(remark)
    
    session.commit()
    print("✅ Sample data created successfully!")