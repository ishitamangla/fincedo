import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const PRODUCTS = [
  { icon: "💰", title: "Personal Loan", to: "/apply/personal-loan",
    text: "Instant funds for weddings, travel, medical needs and more. Flexible tenure up to 60 months." },
  { icon: "💳", title: "Credit Card", to: "/apply/credit-card",
    text: "Choose Basic, Gold or Platinum with rewards matched to your income." },
  { icon: "🏦", title: "Savings Account", to: "/apply/savings",
    text: "Open a Regular, Salary or Premium account with a few simple steps." },
];

function Dashboard() {
  const { user } = useAuth();

  return (
    <div>
      <div className="page-header">
        <h2>Hello, {user.name.split(" ")[0]}</h2>
        <p>Select a product to apply for. Track everything under My Applications.</p>
      </div>

      <div className="grid-3">
        {PRODUCTS.map((p) => (
          <div key={p.title} className="card product-card">
            <div className="product-icon">{p.icon}</div>
            <h3>{p.title}</h3>
            <p>{p.text}</p>
            <Link to={p.to} className="btn">Apply Now</Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Dashboard;
