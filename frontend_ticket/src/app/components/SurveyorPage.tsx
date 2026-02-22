import { useState } from 'react';
import { AlertCircle, CheckCircle, Send, Lightbulb, Bell, FileText, Calendar } from 'lucide-react';

interface Notification {
  id: string;
  ticketId: string;
  message: string;
  type: 'resolved' | 'escalated';
  resolvedBy: string;
  timestamp: string;
  ticket: any;
}

interface SurveyorPageProps {
  onTicketRaised: (ticket: any) => void;
  notifications?: Notification[];
}

const issueTypes = [
  { value: 'app', label: 'App Issue' },
  { value: 'crop', label: 'Crop-related Issue' },
  { value: 'survey', label: 'Survey-related Issue' },
  { value: 'other', label: 'Other Issue' },
];

const states = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

// Mock knowledge base for AI suggestions
const knowledgeBase: { [key: string]: string[] } = {
  'app': [
    'Try logging out and logging back in to refresh your session.',
    'Clear your app cache from Settings > Storage.',
    'Ensure you have the latest version of the app installed.',
    'Check if your internet connection is stable.',
  ],
  'crop': [
    'Verify crop classification using the reference guide in Help section.',
    'Cross-check crop type with the seasonal crop calendar.',
    'Ensure GPS location is accurate for proper crop mapping.',
  ],
  'survey': [
    'Review the survey guidelines document before proceeding.',
    'Make sure all mandatory fields are filled correctly.',
    'Verify land boundaries using satellite imagery.',
    'Check if survey area overlaps with existing records.',
  ],
  'other': [
    'Check the FAQ section for common solutions.',
    'Contact your supervisor for guidance.',
  ],
};

export function SurveyorPage({ onTicketRaised, notifications = [] }: SurveyorPageProps) {
  const [formData, setFormData] = useState({
    issueType: '',
    description: '',
    location: '',
    state: '',
    district: '',
    contactNumber: '',
  });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionAccepted, setSuggestionAccepted] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // API base URL
  const API_BASE_URL = 'http://localhost:8000';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.issueType || !formData.description) {
      alert('Please fill in all required fields');
      return;
    }

    // Check knowledge base
    const issueSuggestions = knowledgeBase[formData.issueType] || [];
    setSuggestions(issueSuggestions);
    setShowSuggestions(true);
  };

  const handleRaiseTicket = async () => {
    setIsSubmitting(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          issueType: formData.issueType,
          description: formData.description,
          location: formData.location,
          state: formData.state,
          district: formData.district,
          contactNumber: formData.contactNumber,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Call the parent callback if provided
        if (onTicketRaised) {
          onTicketRaised(data.ticket);
        }
        
        // Reset form
        setFormData({
          issueType: '',
          description: '',
          location: '',
          state: '',
          district: '',
          contactNumber: '',
        });
        setShowSuggestions(false);
        setSuggestionAccepted(false);
        
        alert(`✅ Ticket ${data.ticket.id} raised successfully! District officer has been notified.`);
      } else {
        throw new Error(data.error || 'Failed to create ticket');
      }
    } catch (error) {
      console.error('Error creating ticket:', error);
      alert('❌ Failed to create ticket. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcceptSuggestion = () => {
    setSuggestionAccepted(true);
    setTimeout(() => {
      setFormData({
        issueType: '',
        description: '',
        location: '',
        state: '',
        district: '',
        contactNumber: '',
      });
      setShowSuggestions(false);
      setSuggestionAccepted(false);
    }, 2000);
  };

  if (suggestionAccepted) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">Issue Resolved!</h2>
          <p className="text-gray-600">
            Great! We're glad the suggestion helped. No ticket has been raised.
          </p>
        </div>
      </div>
    );
  }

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
                <p className="text-sm text-gray-600">Your issue has been resolved</p>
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
                    <span className="font-medium text-gray-800 capitalize">{ticket.issueType}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium text-gray-800">{ticket.state}, {ticket.district}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-800 mb-2">Your Issue</h3>
                <p className="text-gray-700 p-3 bg-gray-50 rounded-lg">{ticket.description}</p>
              </div>

              {ticket.remarks && ticket.remarks.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">Resolution Details</h3>
                  <div className="space-y-3">
                    {ticket.remarks.map((remark: any, index: number) => (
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
            ← Back to Form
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
      <div className="max-w-2xl mx-auto">
        {notifications.length > 0 && (
          <button
            onClick={() => setShowNotifications(true)}
            className="mb-4 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors ml-auto relative"
          >
            <Bell className="w-5 h-5" />
            Notifications
            {notifications.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                {notifications.length}
              </span>
            )}
          </button>
        )}
        
        <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">Raise an Issue</h1>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Issue Type <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.issueType}
                onChange={(e) => setFormData({ ...formData, issueType: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select issue type</option>
                {issueTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Detailed Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px]"
                placeholder="Please describe your issue in detail..."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                State <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select state</option>
                {states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                District <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your district"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Village/Area name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contact Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={formData.contactNumber}
                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your contact number"
                required
                pattern="[0-9]{10}"
              />
              <p className="text-xs text-gray-500 mt-1">Please enter 10-digit mobile number</p>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5" />
              Submit
            </button>
          </form>
        </div>

        {/* Suggestions Modal */}
        {showSuggestions && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-yellow-100 p-3 rounded-full">
                  <Lightbulb className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-800">AI Suggestions</h2>
                  <p className="text-sm text-gray-600">Try these solutions before raising a ticket</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                    <p className="text-gray-700">{suggestion}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleAcceptSuggestion}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  This Helped!
                </button>
                
                <button
                  onClick={handleRaiseTicket}
                  disabled={isSubmitting}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white py-3 px-6 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-5 h-5" />
                      No, Raise Ticket
                    </>
                  )}
                </button>
              </div>

              <button
                onClick={() => setShowSuggestions(false)}
                className="mt-4 w-full text-gray-500 hover:text-gray-700 py-2"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}