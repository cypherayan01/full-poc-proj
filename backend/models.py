from sqlalchemy import Column, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class Ticket(Base):
    __tablename__ = 'tickets'
    
    id = Column(String(50), primary_key=True)
    issue_type = Column(String(50), nullable=False)
    description = Column(Text, nullable=False)
    location = Column(String(200))
    state = Column(String(100), nullable=False)
    district = Column(String(100), nullable=False)
    contact_number = Column(String(15), nullable=False)
    status = Column(String(20), default='open')
    assigned_to = Column(String(20), default='district')
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class TicketRemark(Base):
    __tablename__ = 'ticket_remarks'
    
    id = Column(String(50), primary_key=True)
    ticket_id = Column(String(50), ForeignKey('tickets.id'), nullable=False)
    by = Column(String(100), nullable=False)
    text = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        if not self.id:
            self.id = f"remark-{int(datetime.now().timestamp() * 1000)}"

class Notification(Base):
    __tablename__ = 'notifications'
    
    id = Column(String(50), primary_key=True)
    ticket_id = Column(String(50), ForeignKey('tickets.id'), nullable=False)
    message = Column(String(500), nullable=False)
    notification_type = Column(String(20), nullable=False)
    resolved_by = Column(String(100))
    target_role = Column(String(20), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)