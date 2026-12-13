import { Link } from "react-router-dom";
import {
  FileCheck2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: User },
  { id: "documents", label: "Verification Documents", icon: FileCheck2 },
  { id: "settings", label: "Account Settings", icon: Settings },
];

export default function ProviderSidebar({
  activeTab,
  onSelectTab,
  mobileMenuOpen,
  onToggleMobileMenu,
  onCloseMobileMenu,
  user,
  onLogout,
  isLoggingOut,
}) {
  return (
    <>
      <div
        className={`pdash-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={onCloseMobileMenu}
      />

      <aside
        className={`pdash-sidebar ${mobileMenuOpen ? "open" : ""}`}
        aria-label="Provider Dashboard Navigation"
      >
        <div>
          <Link to="/" className="pdash-brand">
            <span className="pdash-brand-badge">HH</span>
            <span>
              <span className="pdash-brand-name">HireHaat</span>
              <span className="pdash-brand-sub">Partner Portal</span>
            </span>
          </Link>

          <nav className="pdash-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pdash-nav-item ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => onSelectTab(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <Link to="/" className="pdash-nav-item">
              <Home size={18} />
              <span>Back to Homepage</span>
            </Link>
          </nav>
        </div>

        <div className="pdash-sidebar-footer">
          <div className="pdash-user-mini">
            <div className="pdash-user-mini-name">{user?.fullName || "Service Partner"}</div>
            <div className="pdash-user-mini-email">{user?.email || ""}</div>
          </div>

          <button
            type="button"
            className="pdash-nav-item pdash-nav-logout"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={18} />
            <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      <header className="pdash-mobile-bar">
        <Link to="/" className="pdash-mobile-brand">
          <span className="pdash-brand-badge" style={{ width: 28, height: 28, fontSize: 13 }}>
            HH
          </span>
          <span>HireHaat Partner</span>
        </Link>
        <button
          type="button"
          className="pdash-menu-btn"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={onToggleMobileMenu}
        >
          {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </header>
    </>
  );
}
