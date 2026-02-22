from config.database import db
from datetime import datetime
from sqlalchemy import func

class Ticket(db.Model):
    __tablename__ = 'tickets'
    
    id = db.Column(db.String(50), primary_key=True)
    issue_type = db.Column(db.String(50), nullable=False)  # app, crop, survey, other
    description = db.Column(db.Text, nullable=False)
    location = db.Column(db.String(200))
    state = db.Column(db.String(100), nullable=False)
    district = db.Column(db.String(100), nullable=False)
    contact_number = db.Column(db.String(15), nullable=False)
    status = db.Column(db.String(20), default='open')  # open, in-progress, resolved, escalated
    assigned_to = db.Column(db.String(20), default='district')  # district, state, central
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    remarks = db.relationship('TicketRemark', backref='ticket', lazy=True, cascade='all, delete-orphan')
    notifications = db.relationship('Notification', backref='ticket', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Ticket {self.id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'issueType': self.issue_type,
            'description': self.description,
            'location': self.location,
            'state': self.state,
            'district': self.district,
            'contactNumber': self.contact_number,
            'status': self.status,
            'assignedTo': self.assigned_to,
            'createdAt': self.created_at.isoformat(),
            'updatedAt': self.updated_at.isoformat(),
            'remarks': [remark.to_dict() for remark in self.remarks]
        }
    
    @staticmethod
    def generate_ticket_id():
        """Generate a unique ticket ID"""
        timestamp = int(datetime.now().timestamp() * 1000)
        return f'TKT-{timestamp}'

class TicketRemark(db.Model):
    __tablename__ = 'ticket_remarks'
    
    id = db.Column(db.Integer, primary_key=True)
    ticket_id = db.Column(db.String(50), db.ForeignKey('tickets.id'), nullable=False)
    by = db.Column(db.String(100), nullable=False)  # Officer role/name
    text = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<TicketRemark {self.id} for Ticket {self.ticket_id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'by': self.by,
            'text': self.text,
            'timestamp': self.timestamp.isoformat()
        }

class Notification(db.Model):
    __tablename__ = 'notifications'
    
    id = db.Column(db.String(50), primary_key=True)
    ticket_id = db.Column(db.String(50), db.ForeignKey('tickets.id'), nullable=False)
    message = db.Column(db.String(500), nullable=False)
    notification_type = db.Column(db.String(20), nullable=False)  # resolved, escalated
    resolved_by = db.Column(db.String(100))
    target_role = db.Column(db.String(20), nullable=False)  # surveyor, district, state, central
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    is_read = db.Column(db.Boolean, default=False)
    
    def __repr__(self):
        return f'<Notification {self.id}>'
    
    def to_dict(self):
        return {
            'id': self.id,
            'ticketId': self.ticket_id,
            'message': self.message,
            'type': self.notification_type,
            'resolvedBy': self.resolved_by,
            'targetRole': self.target_role,
            'timestamp': self.timestamp.isoformat(),
            'isRead': self.is_read,
            'ticket': self.ticket.to_dict() if self.ticket else None
        }
    
    @staticmethod
    def generate_notification_id(role, timestamp=None):
        """Generate a unique notification ID"""
        if timestamp is None:
            timestamp = int(datetime.now().timestamp() * 1000)
        return f'notif-{role}-{timestamp}'