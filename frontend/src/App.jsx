import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import ApplyPersonalLoan from "./pages/ApplyPersonalLoan";
import ApplyCreditCard from "./pages/ApplyCreditCard";
import ApplySavings from "./pages/ApplySavings";
import MyApplications from "./pages/MyApplications";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import AgentQueue from "./pages/AgentQueue";
import AgentReview from "./pages/AgentReview";
import Support from "./pages/Support";
import SupportTicket from "./pages/SupportTicket";
import AgentTickets from "./pages/AgentTickets";
import AgentTicket from "./pages/AgentTicket";

const secured = (page, role) => (
  <ProtectedRoute role={role}>
    <Layout>{page}</Layout>
  </ProtectedRoute>
);

const customer = (page) => secured(page, "customer");
const agent = (page) => secured(page, "agent");

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      <Route path="/dashboard" element={customer(<Dashboard />)} />
      <Route path="/apply/personal-loan" element={customer(<ApplyPersonalLoan />)} />
      <Route path="/apply/credit-card" element={customer(<ApplyCreditCard />)} />
      <Route path="/apply/savings" element={customer(<ApplySavings />)} />
      <Route path="/applications" element={customer(<MyApplications />)} />
      <Route path="/notifications" element={customer(<Notifications />)} />
      <Route path="/profile" element={customer(<Profile />)} />
      <Route path="/support" element={customer(<Support />)} />
      <Route path="/support/:id" element={customer(<SupportTicket />)} />

      <Route path="/agent" element={agent(<AgentQueue />)} />
      <Route path="/agent/applications/:id" element={agent(<AgentReview />)} />
      <Route path="/agent/tickets" element={agent(<AgentTickets />)} />
      <Route path="/agent/tickets/:id" element={agent(<AgentTicket />)} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
