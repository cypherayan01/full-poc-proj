1. Health Check

  curl http://localhost:8000/health

  2. Create Ticket

  curl -X POST http://localhost:8000/api/tickets \
    -H "Content-Type: application/json" \
    -d '{
      "issueType": "app",
      "description": "App crashes on startup",
      "state": "Punjab", 
      "district": "Ludhiana",
      "contactNumber": "9876543213",
      "location": "Village ABC"
    }'

  3. Get All Tickets

  curl http://localhost:8000/api/tickets

  4. Get Tickets by Role

  # District officer tickets
  curl "http://localhost:8000/api/tickets?role=district"

  # State officer tickets  
  curl "http://localhost:8000/api/tickets?role=state"

  # Central officer tickets
  curl "http://localhost:8000/api/tickets?role=central"

  5. Get Tickets by State/District

  # By state
  curl "http://localhost:8000/api/tickets?state=Maharashtra"

  # By district
  curl "http://localhost:8000/api/tickets?district=Pune"

  # Combined filters
  curl "http://localhost:8000/api/tickets?role=district&state=Maharashtra"

  6. Resolve Ticket

  curl -X PUT http://localhost:8000/api/tickets/resolve \
    -H "Content-Type: application/json" \
    -d '{
      "ticketId": "TKT-1738334400000",
      "remarks": "Issue resolved by updating app version",
      "resolvedBy": "District Officer"
    }'

  7. Escalate Ticket

  curl -X PUT http://localhost:8000/api/tickets/escalate \
    -H "Content-Type: application/json" \
    -d '{
      "ticketId": "TKT-1738330800000",
      "remarks": "Escalating to state level for crop classification review",
      "escalatedBy": "District Officer"
    }'

  8. Get Notifications

  # Surveyor notifications
  curl "http://localhost:8000/api/notifications?role=surveyor"

  # District notifications  
  curl "http://localhost:8000/api/notifications?role=district"

  # State notifications
  curl "http://localhost:8000/api/notifications?role=state"

  # Central notifications
  curl "http://localhost:8000/api/notifications?role=central"

  Quick Test Sequence:

  # 1. Check health
  curl http://localhost:8000/health

  # 2. Create a new ticket
  curl -X POST http://localhost:8000/api/tickets -H "Content-Type: application/json" -d '{"issueType":"survey","description":"GPS not working 
  properly","state":"Rajasthan","district":"Jaipur","contactNumber":"9876543215","location":"Sanganer"}'

  # 3. Get all tickets to see the new one
  curl http://localhost:8000/api/tickets

  # 4. Get district tickets only
  curl "http://localhost:8000/api/tickets?role=district"