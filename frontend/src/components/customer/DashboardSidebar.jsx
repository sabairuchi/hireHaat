import { Link } from "react-router-dom";
import { Compass, LayoutDashboard, LogOut, MapPin, Menu, Settings, User, X } from "lucide-react";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: User },
  { id: "addresses", label: "My Addresses", icon: MapPin },
  { id: "settings", label: "Account Settings", icon: Settings },
];

export default function DashboardSidebar({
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
        className={`custdash-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={onCloseMobileMenu}
      />

      <aside
        className={`custdash-sidebar ${mobileMenuOpen ? "open" : ""}`}
        aria-label="Customer Dashboard Navigation"
      >
        <div>
          <Link to="/" className="custdash-brand">
            <span className="custdash-brand-badge">HH</span>
            <span className="custdash-brand-text">
              <span className="custdash-brand-name">HireHaat</span>
              <span className="custdash-brand-sub">Customer Portal</span>
            </span>
          </Link>

          <nav className="custdash-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`custdash-nav-item ${activeTab === item.id ? "active" : ""}`}
                  onClick={() => onSelectTab(item.id)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <Link to="/" className="custdash-nav-item">
              <Compass size={18} />
              <span>Browse Services</span>
            </Link>
          </nav>
        </div>

        <div className="custdash-sidebar-footer">
          <div className="custdash-user-mini">
            <div className="custdash-user-mini-name">{user?.fullName || "Customer"}</div>
            <div className="custdash-user-mini-email">{user?.email || ""}</div>
          </div>

          <button
            type="button"
            className="custdash-nav-item custdash-nav-logout"
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={18} />
            <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      <header className="custdash-mobile-bar">
        <Link to="/" className="custdash-mobile-brand">
          <span className="custdash-brand-badge" style={{ width: 28, height: 28, fontSize: 13 }}>
            HH
          </span>
          <span>HireHaat</span>
        </Link>
        <button
          type="button"
          className="custdash-menu-btn"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={onToggleMobileMenu}
        >
          {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </header>
    </>
  );
}
