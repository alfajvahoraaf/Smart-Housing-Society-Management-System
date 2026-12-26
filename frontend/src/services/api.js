import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Avoid infinite reload loop if already on /login or checking current auth status
      if (
        window.location.pathname !== "/login" &&
        !err.config?.url?.includes("/auth/me.php") &&
        !err.config?.url?.includes("/auth/login.php")
      ) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

// Auth
export const login = (email, password) => api.post("/auth/login.php", { email, password });
export const logout = () => api.post("/auth/logout.php");
export const getMe = () => api.get("/auth/me.php");
export const changePassword = (data) => api.post("/auth/change-password.php", data);

// Dashboard
export const getDashboardStats = () => api.get("/dashboard/stats.php");

// Residents
export const getResidents = (params) => api.get("/residents/list.php", { params });
export const createResident = (data) => api.post("/residents/create.php", data);
export const getResident = (id) => api.get("/residents/get.php", { params: { id } });
export const updateResident = (data) => api.put("/residents/update.php", data);
export const deleteResident = (id) => api.delete("/residents/delete.php", { params: { id } });

// Flats
export const getFlats = (params) => api.get("/flats/list.php", { params });
export const createFlat = (data) => api.post("/flats/create.php", data);
export const getBuildings = () => api.get("/flats/buildings.php");
export const createBuilding = (data) => api.post("/flats/buildings.php", data);

// Maintenance
export const getBills = (params) => api.get("/maintenance/bills.php", { params });
export const generateBills = (data) => api.post("/maintenance/generate-bills.php", data);
export const getBill = (id) => api.get("/maintenance/get-bill.php", { params: { id } });

// Payments
export const recordPayment = (data) => api.post("/payments/record.php", data);
export const getPayments = (params) => api.get("/payments/list.php", { params });
export const createPaymentOrder = (data) => api.post("/payments/create-order.php", data);
export const verifyPaymentOrder = (data) => api.post("/payments/verify-payment.php", data);

// Complaints
export const getComplaints = (params) => api.get("/complaints/list.php", { params });
export const createComplaint = (data) => api.post("/complaints/create.php", data);
export const getComplaint = (id) => api.get("/complaints/get.php", { params: { id } });
export const updateComplaintStatus = (data) => api.post("/complaints/update-status.php", data);

// Notices
export const getNotices = (params) => api.get("/notices/list.php", { params });
export const createNotice = (data) => api.post("/notices/create.php", data);
export const deleteNotice = (id) => api.post("/notices/delete.php", { id });

// Events
export const getEvents = (params) => api.get("/events/list.php", { params });
export const createEvent = (data) => api.post("/events/create.php", data);
export const deleteEvent = (id) => api.post("/events/delete.php", { id });

// Visitors
export const getVisitors = (params) => api.get("/visitors/list.php", { params });
export const checkInVisitor = (data) => api.post("/visitors/check-in.php", data);
export const checkInExpectedVisitor = (data) => api.post("/visitors/check-in-expected.php", data);
export const checkOutVisitor = (data) => api.post("/visitors/check-out.php", data);
export const registerExpectedVisitor = (data) => api.post("/visitors/register-expected.php", data);

// Maintenance penalties
export const applyPenalties = () => api.post("/maintenance/apply-penalties.php");

// Family Members
export const getFamilyMembers = (resident_id) => api.get("/residents/family.php", { params: resident_id ? { resident_id } : {} });
export const addFamilyMember = (data) => api.post("/residents/family.php", data);
export const deleteFamilyMember = (id) => api.delete("/residents/family.php", { params: { id } });

// Domestic Help
export const getDomesticHelp = (params) => api.get("/domestic-help/index.php", { params });
export const createDomesticHelp = (data) => api.post("/domestic-help/index.php", data);
export const toggleDomesticHelp = (id) => api.post("/domestic-help/index.php", { action: "toggle_entry", id });
export const deleteDomesticHelp = (id) => api.delete("/domestic-help/index.php", { params: { id } });

// Parcels
export const getParcels = (params) => api.get("/parcels/index.php", { params });
export const logParcel = (data) => api.post("/parcels/index.php", data);
export const collectParcel = (id) => api.post("/parcels/index.php", { action: "collect", id });

// SOS Alerts
export const getSosAlerts = () => api.get("/sos/index.php");
export const triggerSos = (data) => api.post("/sos/index.php", data);
export const updateSosStatus = (id, status) => api.post("/sos/index.php", { action: "update_status", id, status });

// Expenses
export const getExpenses = (params) => api.get("/expenses/index.php", { params });
export const createExpense = (data) => api.post("/expenses/index.php", data);
export const deleteExpense = (id) => api.delete("/expenses/index.php", { params: { id } });

// Amenities
export const getAmenities = () => api.get("/amenities/index.php");
export const createAmenity = (data) => api.post("/amenities/index.php", { action: "create_amenity", ...data });
export const bookAmenity = (data) => api.post("/amenities/index.php", { action: "book", ...data });
export const updateBookingStatus = (id, status, admin_note = "") =>
  api.post("/amenities/index.php", { action: "update_booking_status", id, status, admin_note });

// Polls
export const getPolls = () => api.get("/polls/index.php");
export const createPoll = (data) => api.post("/polls/index.php", { action: "create", ...data });
export const togglePoll = (id) => api.post("/polls/index.php", { action: "toggle", id });
export const votePoll = (poll_id, option_id) => api.post("/polls/index.php", { action: "vote", poll_id, option_id });

// Vehicles
export const getVehicles = (params) => api.get("/vehicles/index.php", { params });
export const createVehicle = (data) => api.post("/vehicles/index.php", data);
export const deleteVehicle = (id) => api.delete("/vehicles/index.php", { params: { id } });

// Documents
export const getDocuments = () => api.get("/documents/index.php");
export const uploadDocument = (formData) =>
  api.post("/documents/index.php", formData, { headers: { "Content-Type": "multipart/form-data" } });
export const deleteDocument = (id) => api.delete("/documents/index.php", { params: { id } });

// Service Vendors
export const getVendors = () => api.get("/vendors/index.php");
export const createVendor = (data) => api.post("/vendors/index.php", data);
export const deleteVendor = (id) => api.delete("/vendors/index.php", { params: { id } });

// Classifieds
export const getClassifieds = (params) => api.get("/classifieds/index.php", { params });
export const createClassified = (data) => api.post("/classifieds/index.php", data);
export const closeClassified = (id) => api.post("/classifieds/index.php", { action: "close", id });
export const deleteClassified = (id) => api.delete("/classifieds/index.php", { params: { id } });

// Notifications
export const getNotifications = (params) => api.get("/notifications/list.php", { params });
export const markNotificationsRead = (id) => api.post("/notifications/mark-read.php", id ? { id } : {});

// Staff
export const getStaff = () => api.get("/staff/list.php");
export const createStaff = (data) => api.post("/staff/create.php", data);
export const deleteStaff = (id) => api.post("/staff/delete.php", { id });

// Settings
export const getSettings = () => api.get("/settings/get.php");
export const updateSettings = (data) => api.post("/settings/update.php", data);

// Reports
export const getReport = (year) => api.get("/reports/summary.php", { params: { year } });

export default api;
