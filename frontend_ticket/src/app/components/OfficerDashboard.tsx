import { useState } from 'react';
import { 
  AlertCircle, 
  Clock, 
  CheckCircle, 
  ArrowUpCircle, 
  MessageSquare,
  Mail,
  Phone,
  MapPin,
  Calendar,
  User,
  TrendingUp,
  FileText,
  Bell
} from 'lucide-react';

interface Ticket {
  id: string;
  issueType: string;
  description: string;
  location: string;
  state: string;
  district: string;
  contactNumber: string;
  status: string;
  createdAt: string;
  assignedTo: string;
  remarks: Array<{
    by: string;
    text: string;
    timestamp: string;
  }>;
}

interface Notification {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'warning' | 'error';
  ticketId: string;
  ticket: Ticket;
}

interface OfficerDashboardProps {
  role: 'district' | 'state' | 'central';
  tickets: Ticket[];
  notifications?: Notification[];
  filterState?: string;
  filterDistrict?: string;
  onResolveTicket: (ticketId: string, remarks: string) => void;
  onEscalateTicket: (ticketId: string, remarks: string) => void;
}

const issueTypeLabels: { [key: string]: string } = {
  'app': 'App Issue',
  'crop': 'Crop-related Issue',
  'survey': 'Survey-related Issue',
  'other': 'Other Issue',
};

const statusColors: { [key: string]: string } = {
  'open': 'bg-blue-100 text-blue-800',
  'in-progress': 'bg-yellow-100 text-yellow-800',
  'resolved': 'bg-green-100 text-green-800',
  'escalated': 'bg-orange-100 text-orange-800',
};

export function OfficerDashboard({ 
  role, 
  tickets, 
  notifications = [],
  filterState, 
  filterDistrict,
  onResolveTicket, 
  onEscalateTicket 
}: OfficerDashboardProps) {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [remarks, setRemarks] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

  const roleLabels = {
    district: 'District Officer',
    state: 'State Officer',
    central: 'Central Officer',
  };

  const filteredTickets = tickets.filter(ticket => {
    if (ticket.assignedTo !== role) return false;
    if (filterState && ticket.state !== filterState) return false;
    if (filterDistrict && ticket.district !== filterDistrict) return false;
    return true;
  });

  const stats = {
    total: filteredTickets.length,
    open: filteredTickets.filter(t => t.status === 'open').length,
    inProgress: filteredTickets.filter(t => t.status === 'in-progress').length,
    resolved: filteredTickets.filter(t => t.status === 'resolved').length,
  };

  const handleResolve = () => {
    if (!selectedTicket || !remarks.trim()) {
      alert('Please enter remarks before resolving');
      return;
    }
    onResolveTicket(selectedTicket.id, remarks);
    setSelectedTicket(null);
    setRemarks('');
  };

  const handleEscalate = () => {
    if (!selectedTicket || !remarks.trim()) {
      alert('Please enter remarks before escalating');
      return;
    }
    onEscalateTicket(selectedTicket.id, remarks);
    setSelectedTicket(null);
    setRemarks('');
  };

  if (selectedNotification) {
    const ticket = selectedNotification.ticket;
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => setSelectedNotification(null)}
            className="mb-4 text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Notifications
          </button>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b">
              <div className="bg-green-100 p-3 rounded-full">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-800">Ticket Resolved</h2>
                <p className="text-sm text-gray-600">Resolution notification</p>
              </div>
            </div>

            <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-green-800 font-medium mb-1">{selectedNotification.message}</p>
              <p className="text-sm text-gray-600">
                Resolved on {new Date(selectedNotification.timestamp).toLocaleString()}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Ticket Details</h3>
                <div className="grid gap-3 text-sm">
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">Ticket ID:</span>
                    <span className="font-medium text-gray-800">{ticket.id}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">Issue Type:</span>
                    <span className="font-medium text-gray-800 capitalize">{issueTypeLabels[ticket.issueType]}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium text-gray-800">{ticket.state}, {ticket.district}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Issue Description</h3>
                <p className="text-gray-700 p-3 bg-gray-50 rounded-lg">{ticket.description}</p>
              </div>

              {ticket.remarks && ticket.remarks.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Resolution Details</h3>
                  <div className="space-y-3">
                    {ticket.remarks.map((remark, index) => (
                      <div key={index} className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold text-gray-800">{remark.by}</span>
                          <span className="text-sm text-gray-500">
                            • {new Date(remark.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-gray-700">{remark.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showNotifications) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => setShowNotifications(false)}
            className="mb-4 text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Dashboard
          </button>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center gap-3 mb-6">
              <Bell className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-semibold text-gray-800">Notifications</h2>
              <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded-full">
                {notifications.length}
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="text-center py-12">
                <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No notifications yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => setSelectedNotification(notification)}
                    className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="bg-green-100 p-2 rounded-full flex-shrink-0">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-800 mb-1">{notification.message}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(notification.timestamp).toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {notification.ticketId}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (selectedTicket) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setSelectedTicket(null)}
            className="mb-4 text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Dashboard
          </button>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Ticket Details</h2>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[selectedTicket.status]}`}>
                {selectedTicket.status.toUpperCase()}
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div>
                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <FileText className="w-5 h-5" />
                  <span className="font-semibold">Ticket ID:</span>
                  <span>{selectedTicket.id}</span>
                </div>
                
                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-semibold">Issue Type:</span>
                  <span>{issueTypeLabels[selectedTicket.issueType]}</span>
                </div>

                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <Calendar className="w-5 h-5" />
                  <span className="font-semibold">Created:</span>
                  <span>{new Date(selectedTicket.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <MapPin className="w-5 h-5" />
                  <span className="font-semibold">Location:</span>
                  <span>{selectedTicket.location || 'N/A'}</span>
                </div>

                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <MapPin className="w-5 h-5" />
                  <span className="font-semibold">State:</span>
                  <span>{selectedTicket.state}</span>
                </div>

                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <MapPin className="w-5 h-5" />
                  <span className="font-semibold">District:</span>
                  <span>{selectedTicket.district}</span>
                </div>

                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <Phone className="w-5 h-5" />
                  <span className="font-semibold">Contact:</span>
                  <span>{selectedTicket.contactNumber}</span>
                </div>
              </div>
            </div>

            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Description</h3>
              <p className="text-gray-700">{selectedTicket.description}</p>
            </div>

            {selectedTicket.remarks.length > 0 && (
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 mb-3">Previous Remarks</h3>
                <div className="space-y-3">
                  {selectedTicket.remarks.map((remark, index) => (
                    <div key={index} className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                      <div className="flex items-center gap-2 mb-2">
                        <User className="w-4 h-4 text-gray-600" />
                        <span className="font-semibold text-gray-800">{remark.by}</span>
                        <span className="text-sm text-gray-500">
                          • {new Date(remark.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-gray-700">{remark.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Add Remarks <span className="text-red-500">*</span>
              </label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[100px]"
                placeholder="Enter your remarks and actions taken..."
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleResolve}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-5 h-5" />
                Resolve Issue
              </button>
              {role !== 'central' && (
                <button
                  onClick={handleEscalate}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <ArrowUpCircle className="w-5 h-5" />
                  Escalate to {role === 'district' ? 'State' : 'Central'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">{roleLabels[role]} Dashboard</h1>
            <p className="text-gray-600">Manage and resolve tickets assigned to you</p>
          </div>
          {notifications.length > 0 && (
            <button
              onClick={() => setShowNotifications(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              Notifications
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                {notifications.length}
              </span>
            </button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="bg-yellow-100 p-3 rounded-lg">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Open</p>
                <p className="text-2xl font-bold text-gray-800">{stats.open}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-gray-800">{stats.inProgress}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Resolved</p>
                <p className="text-2xl font-bold text-gray-800">{stats.resolved}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tickets List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800">Assigned Tickets</h2>
          </div>

          {filteredTickets.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No tickets assigned</p>
              <p className="text-gray-400 text-sm">You're all caught up!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => setSelectedTicket(ticket)}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-gray-800">{ticket.id}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[ticket.status]}`}>
                          {ticket.status}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-2">{issueTypeLabels[ticket.issueType]}</p>
                      
                      <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          <span>{ticket.state}, {ticket.district}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Phone className="w-4 h-4" />
                          <span>{ticket.contactNumber}</span>
                        </div>
                      </div>
                    </div>

                    <button className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-medium transition-colors self-start md:self-center">
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}