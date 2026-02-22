import { useState } from 'react';
import { SurveyorPage } from '@/app/components/SurveyorPage';
import { OfficerDashboard } from '@/app/components/OfficerDashboard';
import { Users, ClipboardList, ArrowLeft } from 'lucide-react';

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
  ticketId: string;
  message: string;
  type: 'resolved' | 'escalated';
  resolvedBy: string;
  timestamp: string;
  ticket: Ticket;
}

type Role = 'surveyor' | 'district' | 'state' | 'central' | null;

// Demo tickets for testing
const initialTickets: Ticket[] = [
  {
    id: 'TKT-1738334400000',
    issueType: 'app',
    description: 'App is crashing when trying to submit survey data. Error occurs after filling all fields and clicking submit button.',
    location: 'Rajpur Village',
    state: 'Maharashtra',
    district: 'Pune',
    contactNumber: '9876543210',
    status: 'open',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    assignedTo: 'district',
    remarks: [],
  },
  {
    id: 'TKT-1738330800000',
    issueType: 'crop',
    description: 'Unable to identify crop type correctly. The system is showing wrong crop classification for wheat fields.',
    location: 'Khandala',
    state: 'Maharashtra',
    district: 'Satara',
    contactNumber: '9876543211',
    status: 'escalated',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    assignedTo: 'state',
    remarks: [
      {
        by: 'District Officer',
        text: 'This issue requires state-level intervention. The crop classification algorithm needs to be reviewed.',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      }
    ],
  },
  {
    id: 'TKT-1738327200000',
    issueType: 'survey',
    description: 'GPS coordinates are not accurate. There is a 50-meter deviation in land boundary mapping.',
    location: 'Nashik',
    state: 'Gujarat',
    district: 'Ahmedabad',
    contactNumber: '9876543212',
    status: 'escalated',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    assignedTo: 'central',
    remarks: [
      {
        by: 'District Officer',
        text: 'GPS calibration issue detected. Escalating to state level.',
        timestamp: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
      },
      {
        by: 'State Officer',
        text: 'This is a system-wide GPS issue affecting multiple districts. Escalating to central team for immediate action.',
        timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      }
    ],
  },
];

export default function App() {
  const [currentRole, setCurrentRole] = useState<Role>(null);
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedState, setSelectedState] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const handleTicketRaised = (ticket: Ticket) => {
    setTickets(prev => [...prev, ticket]);
    // Mock notification
    console.log(`📧 Notification sent to District Officer via WhatsApp and Email`);
    console.log(`Ticket ${ticket.id} created for ${ticket.state}, ${ticket.district}`);
  };

  const handleResolveTicket = (ticketId: string, remarks: string) => {
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const resolvedBy = currentRole === 'district' ? 'District Officer' : 
                       currentRole === 'state' ? 'State Officer' : 'Central Officer';

    const updatedTicket = {
      ...ticket,
      status: 'resolved',
      remarks: [
        ...ticket.remarks,
        {
          by: resolvedBy,
          text: remarks,
          timestamp: new Date().toISOString(),
        }
      ]
    };

    setTickets(prev => prev.map(t => t.id === ticketId ? updatedTicket : t));

    // Create notifications for all levels below the current role
    const newNotifications: Notification[] = [];
    const notificationMessage = `Ticket ${ticketId} has been resolved by ${resolvedBy}`;
    const timestamp = new Date().toISOString();

    // Always notify surveyor
    newNotifications.push({
      id: `notif-surveyor-${Date.now()}`,
      ticketId,
      message: notificationMessage,
      type: 'resolved',
      resolvedBy,
      timestamp,
      ticket: updatedTicket,
    });

    // Notify district if resolved by state or central
    if (currentRole === 'state' || currentRole === 'central') {
      newNotifications.push({
        id: `notif-district-${Date.now()}`,
        ticketId,
        message: notificationMessage,
        type: 'resolved',
        resolvedBy,
        timestamp,
        ticket: updatedTicket,
      });
    }

    // Notify state if resolved by central
    if (currentRole === 'central') {
      newNotifications.push({
        id: `notif-state-${Date.now()}`,
        ticketId,
        message: notificationMessage,
        type: 'resolved',
        resolvedBy,
        timestamp,
        ticket: updatedTicket,
      });
    }

    setNotifications(prev => [...prev, ...newNotifications]);

    alert(`✅ Ticket ${ticketId} has been resolved successfully! Notifications sent to all relevant parties.`);
  };

  const handleEscalateTicket = (ticketId: string, remarks: string) => {
    const nextLevel = currentRole === 'district' ? 'state' : 'central';
    const nextLevelName = nextLevel === 'state' ? 'State Officer' : 'Central Officer';

    setTickets(prev => prev.map(ticket => {
      if (ticket.id === ticketId) {
        return {
          ...ticket,
          status: 'escalated',
          assignedTo: nextLevel,
          remarks: [
            ...ticket.remarks,
            {
              by: currentRole === 'district' ? 'District Officer' : 'State Officer',
              text: remarks,
              timestamp: new Date().toISOString(),
            }
          ]
        };
      }
      return ticket;
    }));

    // Mock notification
    console.log(`📧 Notification sent to ${nextLevelName} via WhatsApp and Email`);
    alert(`🔼 Ticket ${ticketId} has been escalated to ${nextLevelName}!`);
  };

  if (currentRole === null) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 flex items-center justify-center p-4">
        <div className="max-w-4xl w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800 mb-3">Ticketing System</h1>
            <p className="text-gray-600 text-lg">Multi-tier Issue Management Portal</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => setCurrentRole('surveyor')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all hover:-translate-y-1 group"
            >
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-200 transition-colors">
                <ClipboardList className="w-8 h-8 text-blue-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Surveyor</h2>
              <p className="text-gray-600 text-sm">Raise new issues and tickets</p>
              <div className="mt-4 text-blue-600 font-medium">Login →</div>
            </button>

            <button
              onClick={() => setCurrentRole('district')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all hover:-translate-y-1 group"
            >
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-green-200 transition-colors">
                <Users className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">District Officer</h2>
              <p className="text-gray-600 text-sm">Manage district-level tickets</p>
              <div className="mt-4 text-green-600 font-medium">Login →</div>
            </button>

            <button
              onClick={() => setCurrentRole('state')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all hover:-translate-y-1 group"
            >
              <div className="bg-orange-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-orange-200 transition-colors">
                <Users className="w-8 h-8 text-orange-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">State Officer</h2>
              <p className="text-gray-600 text-sm">Handle escalated state issues</p>
              <div className="mt-4 text-orange-600 font-medium">Login →</div>
            </button>

            <button
              onClick={() => setCurrentRole('central')}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-all hover:-translate-y-1 group"
            >
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-purple-200 transition-colors">
                <Users className="w-8 h-8 text-purple-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Central Officer</h2>
              <p className="text-gray-600 text-sm">Resolve critical escalations</p>
              <div className="mt-4 text-purple-600 font-medium">Login →</div>
            </button>
          </div>

          <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
            <h3 className="font-semibold text-gray-800 mb-4">System Overview</h3>
            <div className="flex items-center justify-center gap-4 text-sm flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-gray-700">Surveyor raises tickets</span>
              </div>
              <span className="text-gray-400">→</span>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-gray-700">District reviews</span>
              </div>
              <span className="text-gray-400">→</span>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-gray-700">State handles escalations</span>
              </div>
              <span className="text-gray-400">→</span>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-gray-700">Central resolves critical issues</span>
              </div>
            </div>
          </div>

          {tickets.length > 0 && (
            <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
              <h3 className="font-semibold text-gray-800 mb-4">System Statistics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{tickets.length}</div>
                  <div className="text-sm text-gray-600">Total Tickets</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-600">
                    {tickets.filter(t => t.status === 'open').length}
                  </div>
                  <div className="text-sm text-gray-600">Open</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-orange-600">
                    {tickets.filter(t => t.status === 'escalated').length}
                  </div>
                  <div className="text-sm text-gray-600">Escalated</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {tickets.filter(t => t.status === 'resolved').length}
                  </div>
                  <div className="text-sm text-gray-600">Resolved</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setCurrentRole(null)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Login
          </button>
          <div className="text-right">
            <p className="text-sm text-gray-600">Logged in as</p>
            <p className="font-semibold text-gray-800 capitalize">
              {currentRole === 'surveyor' ? 'Surveyor' :
               currentRole === 'district' ? 'District Officer' :
               currentRole === 'state' ? 'State Officer' : 'Central Officer'}
            </p>
          </div>
        </div>
      </div>

      {currentRole === 'surveyor' && (
        <SurveyorPage 
          onTicketRaised={handleTicketRaised}
          notifications={notifications.filter(n => n.id.includes('surveyor'))}
        />
      )}

      {currentRole === 'district' && (
        <OfficerDashboard
          role="district"
          tickets={tickets}
          notifications={notifications.filter(n => n.id.includes('district'))}
          filterState={selectedState}
          filterDistrict={selectedDistrict}
          onResolveTicket={handleResolveTicket}
          onEscalateTicket={handleEscalateTicket}
        />
      )}

      {currentRole === 'state' && (
        <OfficerDashboard
          role="state"
          tickets={tickets}
          notifications={notifications.filter(n => n.id.includes('state'))}
          filterState={selectedState}
          onResolveTicket={handleResolveTicket}
          onEscalateTicket={handleEscalateTicket}
        />
      )}

      {currentRole === 'central' && (
        <OfficerDashboard
          role="central"
          tickets={tickets}
          onResolveTicket={handleResolveTicket}
          onEscalateTicket={handleEscalateTicket}
        />
      )}
    </div>
  );
}