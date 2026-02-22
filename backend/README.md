# AgriStack Ticketing System Backend

A complete Python Flask backend following MVC architecture for the AgriStack ticketing system with PostgreSQL database.

## Features

- **Multi-tier Ticket Management**: Support for surveyor, district, state, and central officer roles
- **RESTful API**: Complete CRUD operations for tickets and notifications
- **PostgreSQL Database**: Robust data storage with proper relationships
- **Notification System**: Email and WhatsApp integration support
- **MVC Architecture**: Clean separation of concerns
- **CORS Support**: Frontend integration ready

## Project Structure

```
backend/
├── app.py                 # Application entry point
├── config/
│   ├── config.py         # Configuration settings
│   └── database.py       # Database initialization
├── models/
│   ├── __init__.py
│   └── ticket.py         # Database models
├── controllers/
│   ├── __init__.py
│   ├── ticket_controller.py      # Ticket business logic
│   └── notification_controller.py # Notification logic
├── routes/
│   ├── __init__.py
│   ├── ticket_routes.py   # API routes for tickets
│   └── auth_routes.py     # Authentication routes
├── services/
│   ├── __init__.py
│   └── notification_service.py # Email/WhatsApp service
├── utils/
│   ├── __init__.py
│   └── database_init.py   # Database initialization utility
├── requirements.txt       # Python dependencies
├── .env.example          # Environment variables template
└── README.md            # This file
```

## API Endpoints

### Tickets
- `POST /api/tickets` - Create new ticket
- `GET /api/tickets` - Get tickets with filters
- `GET /api/tickets/<ticket_id>` - Get specific ticket
- `PUT /api/tickets/resolve` - Resolve ticket
- `PUT /api/tickets/escalate` - Escalate ticket
- `GET /api/tickets/statistics` - Get ticket statistics

### Notifications
- `GET /api/notifications` - Get notifications for role
- `PUT /api/notifications/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read
- `GET /api/notifications/count` - Get unread notification count

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/verify` - Verify token
- `POST /api/auth/logout` - User logout

## Database Schema

### Tickets Table
- `id` (Primary Key) - Unique ticket identifier
- `issue_type` - Type of issue (app, crop, survey, other)
- `description` - Detailed description
- `location` - Village/area name
- `state` - State name
- `district` - District name
- `contact_number` - Reporter's contact
- `status` - Current status (open, in-progress, resolved, escalated)
- `assigned_to` - Current assignee level (district, state, central)
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Ticket Remarks Table
- `id` (Primary Key)
- `ticket_id` (Foreign Key) - References tickets table
- `by` - Officer who made the remark
- `text` - Remark content
- `timestamp` - When remark was made

### Notifications Table
- `id` (Primary Key) - Unique notification identifier
- `ticket_id` (Foreign Key) - References tickets table
- `message` - Notification message
- `notification_type` - Type (resolved, escalated)
- `resolved_by` - Who resolved/escalated
- `target_role` - Who should receive notification
- `timestamp` - When notification was created
- `is_read` - Read status

## Quick Start

Follow these steps to set up and run the backend:

### 1. Prerequisites
- Python 3.8 or higher
- PostgreSQL 12 or higher
- pip (Python package manager)

### 2. Database Setup

```bash
# Install PostgreSQL (on macOS with Homebrew)
brew install postgresql@14
brew services start postgresql@14

# Create database
createdb agristack_tickets

# Or using PostgreSQL command line
psql postgres
CREATE DATABASE agristack_tickets;
\\q
```

### 3. Backend Setup

```bash
# Navigate to backend directory
cd backend/

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\\Scripts\\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env file with your database credentials
```

### 4. Environment Configuration

Edit the `.env` file:

```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost/agristack_tickets

# Application Configuration  
DEBUG=True
SECRET_KEY=your-secret-key-change-in-production
JWT_SECRET_KEY=jwt-secret-key-change-in-production
```

### 5. Initialize Database

```bash
# Run database initialization
python utils/database_init.py
```

### 6. Run the Application

```bash
# Start the Flask server
python app.py

# The server will run on http://localhost:5000
```

## Testing the API

### Using curl

```bash
# Health check
curl http://localhost:5000/

# Create a new ticket
curl -X POST http://localhost:5000/api/tickets \\
  -H "Content-Type: application/json" \\
  -d '{
    "issueType": "app",
    "description": "App crashes on startup",
    "state": "Maharashtra",
    "district": "Mumbai",
    "contactNumber": "9876543210",
    "location": "Bandra"
  }'

# Get all tickets
curl http://localhost:5000/api/tickets

# Get tickets for district role
curl "http://localhost:5000/api/tickets?role=district"

# Get ticket statistics
curl "http://localhost:5000/api/tickets/statistics?role=district"
```

### Using Python requests

```python
import requests

# Create ticket
response = requests.post('http://localhost:5000/api/tickets', json={
    'issueType': 'crop',
    'description': 'Crop identification issue',
    'state': 'Punjab',
    'district': 'Ludhiana',
    'contactNumber': '9876543211',
    'location': 'Village ABC'
})
print(response.json())

# Get tickets
response = requests.get('http://localhost:5000/api/tickets?role=district')
print(response.json())
```

## Production Deployment

### Using Gunicorn

```bash
# Install gunicorn (already in requirements.txt)
pip install gunicorn

# Run with gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### Environment Variables for Production

```env
DEBUG=False
DATABASE_URL=postgresql://user:pass@prod-db-host/agristack_tickets
SECRET_KEY=strong-random-secret-key
JWT_SECRET_KEY=strong-random-jwt-key
```

### Using Docker

```dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "app:app"]
```

## Frontend Integration

The backend is configured with CORS to accept requests from:
- http://localhost:3000 (React development server)
- http://localhost:5173 (Vite development server)

Update the frontend API base URL to: `http://localhost:5000/api`

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   ```bash
   # Check PostgreSQL is running
   brew services list | grep postgresql
   
   # Check database exists
   psql -l | grep agristack
   ```

2. **Port Already in Use**
   ```bash
   # Kill process on port 5000
   lsof -ti:5000 | xargs kill -9
   ```

3. **Module Import Errors**
   ```bash
   # Ensure virtual environment is activated
   which python
   # Should show path to venv/bin/python
   
   # Reinstall dependencies
   pip install -r requirements.txt
   ```

4. **Permission Errors (PostgreSQL)**
   ```bash
   # Fix PostgreSQL permissions
   sudo chown -R $(whoami) /opt/homebrew/var/postgresql@14
   ```

## API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Error description"
}
```

## Contributing

1. Follow Python PEP 8 style guidelines
2. Add proper error handling and logging
3. Write unit tests for new features
4. Update API documentation

## License

This project is part of the AgriStack system for agricultural survey management.