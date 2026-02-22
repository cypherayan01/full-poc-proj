from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class TicketCreate(BaseModel):
    issueType: str
    description: str
    location: Optional[str] = ""
    state: str
    district: str
    contactNumber: str

class TicketRemark(BaseModel):
    by: str
    text: str
    timestamp: str

class TicketResponse(BaseModel):
    id: str
    issueType: str
    description: str
    location: str
    state: str
    district: str
    contactNumber: str
    status: str
    assignedTo: str
    createdAt: str
    remarks: List[TicketRemark]

class ResolveTicketRequest(BaseModel):
    ticketId: str
    remarks: str
    resolvedBy: str

class EscalateTicketRequest(BaseModel):
    ticketId: str
    remarks: str
    escalatedBy: str