import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Edit3,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plus,
  Settings,
  Shield,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getCurrentUser, requestPasswordReset } from "../../services/authService";
import { extractApiErrorMessage } from "../../services/apiClient";
import {
  addCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
  fetchCustomerProfile,
  updateCustomerAddress,
  updateCustomerProfile,
} from "../../services/customerService";
import "./CustomerDashboard.css";

const EMPTY_ADDRESS = {
  label: "Home",
  houseNumber: "",
  street: "",
  city: "",
  state: "",
  pincode: "",
  landmark: "",
  isDefault: false,
};

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: User },
  { id: "addresses", label: "My Addresses", icon: MapPin },
  { id: "settings", label: "Account Settings", icon: Settings },
];

export default function CustomerDashboard() {
  const { user, syncUser, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Live customer data from /api/auth/me, /api/customer/profile, /api/customer/addresses
  const [profileExtra, setProfileExtra] = useState({ createdAt: null });
  const [addresses, setAddresses] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState("");

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: "", text: "" });

  // Address form state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressFeedback, setAddressFeedback] = useState({ type: "", text: "" });
  const [deletingAddressId, setDeletingAddressId] = useState(null);

  // Account security password reset state
  const [resetSending, setResetSending] = useState(false);
  const [resetFeedback, setResetFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;

    async function fetchDashboardData() {
      try {
        const [me, profile, savedAddresses] = await Promise.all([
          getCurrentUser(),
          fetchCustomerProfile(),
          fetchCustomerAddresses(),
        ]);

        if (!active) return;

        if (me) {
          syncUser(me);
          setProfileForm({
            fullName: me.fullName || "",
            phone: me.phone || "",
          });
        }
        if (profile) {
          setProfileExtra({ createdAt: profile.createdAt || null });
        }
        setAddresses(Array.isArray(savedAddresses) ? savedAddresses : []);
      } catch (error) {
        if (active) {
          setDataError(
            extractApiErrorMessage(error, "Unable to load your customer account details.")
          );
        }
      } finally {
        if (active) {
          setIsLoadingData(false);
        }
      }
    }

    fetchDashboardData();
    return () => {
      active = false;
    };
  }, [syncUser]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (profileSaving) return;

    const trimmedName = profileForm.fullName.trim();
    const trimmedPhone = profileForm.phone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setProfileFeedback({
        type: "error",
        text: "Full name must be between 2 and 100 characters.",
      });
      return;
    }

    if (!/^\+?[0-9]{7,15}$/.test(trimmedPhone)) {
      setProfileFeedback({
        type: "error",
        text: "Please enter a valid phone number (7 to 15 digits, optional +).",
      });
      return;
    }

    setProfileSaving(true);
    setProfileFeedback({ type: "", text: "" });
    try {
      const res = await updateCustomerProfile({
        fullName: trimmedName,
        phone: trimmedPhone,
      });
      const updated = res?.data;
      if (updated) {
        syncUser({
          fullName: updated.fullName,
          phone: updated.phone,
        });
        setProfileForm({
          fullName: updated.fullName,
          phone: updated.phone,
        });
      }
      setIsEditingProfile(false);
      setProfileFeedback({
        type: "success",
        text: res?.message || "Profile updated successfully.",
      });
    } catch (error) {
      setProfileFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to update profile."),
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({ ...EMPTY_ADDRESS, isDefault: addresses.length === 0 });
    setAddressFeedback({ type: "", text: "" });
    setShowAddressForm(true);
    setActiveTab("addresses");
  };

  const openEditAddress = (addr) => {
    setEditingAddressId(addr._id);
    setAddressForm({
      label: addr.label || "Home",
      houseNumber: addr.houseNumber || "",
      street: addr.street || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || "",
      landmark: addr.landmark || "",
      isDefault: Boolean(addr.isDefault),
    });
    setAddressFeedback({ type: "", text: "" });
    setShowAddressForm(true);
    setActiveTab("addresses");
  };

  const handleAddressSave = async (e) => {
    e.preventDefault();
    if (addressSaving) return;

    const requiredFields = ["houseNumber", "street", "city", "state", "pincode"];
    for (const key of requiredFields) {
      if (!addressForm[key].trim()) {
        setAddressFeedback({
          type: "error",
          text: `Please fill in ${key === "houseNumber" ? "house / flat number" : key}.`,
        });
        return;
      }
    }

    if (!/^[1-9][0-9]{5}$/.test(addressForm.pincode.trim())) {
      setAddressFeedback({
        type: "error",
        text: "Please provide a valid 6-digit PIN code.",
      });
      return;
    }

    setAddressSaving(true);
    setAddressFeedback({ type: "", text: "" });
    try {
      if (editingAddressId) {
        const res = await updateCustomerAddress(editingAddressId, addressForm);
        setAddressFeedback({
          type: "success",
          text: res?.message || "Address updated successfully.",
        });
      } else {
        const res = await addCustomerAddress(addressForm);
        setAddressFeedback({
          type: "success",
          text: res?.message || "Address added successfully.",
        });
      }
      const refreshed = await fetchCustomerAddresses();
      setAddresses(Array.isArray(refreshed) ? refreshed : []);
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddressForm(EMPTY_ADDRESS);
    } catch (error) {
      setAddressFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to save address."),
      });
    } finally {
      setAddressSaving(false);
    }
  };

  const handleSetDefaultAddress = async (addr) => {
    if (addr.isDefault) return;
    setAddressFeedback({ type: "", text: "" });
    try {
      await updateCustomerAddress(addr._id, { isDefault: true });
      const refreshed = await fetchCustomerAddresses();
      setAddresses(Array.isArray(refreshed) ? refreshed : []);
      setAddressFeedback({
        type: "success",
        text: "Default address updated.",
      });
    } catch (error) {
      setAddressFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Could not update default address."),
      });
    }
  };

  const handleDeleteAddress = async (addressId) => {
    if (deletingAddressId) return;
    setDeletingAddressId(addressId);
    setAddressFeedback({ type: "", text: "" });
    try {
      const res = await deleteCustomerAddress(addressId);
      const refreshed = await fetchCustomerAddresses();
      setAddresses(Array.isArray(refreshed) ? refreshed : []);
      setAddressFeedback({
        type: "success",
        text: res?.message || "Address deleted.",
      });
    } catch (error) {
      setAddressFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to delete address."),
      });
    } finally {
      setDeletingAddressId(null);
    }
  };

  const handleRequestPasswordReset = async () => {
    if (resetSending || !user?.email) return;
    setResetSending(true);
    setResetFeedback({ type: "", text: "" });
    try {
      const res = await requestPasswordReset(user.email);
      setResetFeedback({
        type: "success",
        text:
          res?.message ||
          "If an account exists for this email, a password reset link has been sent.",
      });
    } catch (error) {
      setResetFeedback({
        type: "error",
        text: extractApiErrorMessage(error, "Unable to send password reset link."),
      });
    } finally {
      setResetSending(false);
    }
  };

  const formattedMemberSince = profileExtra.createdAt
    ? new Date(profileExtra.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  const showProfileSection = activeTab === "dashboard" || activeTab === "profile";
  const showAddressSection = activeTab === "dashboard" || activeTab === "addresses";
  const showSecuritySection = activeTab === "dashboard" || activeTab === "settings";

  return (
    <div className="custdash-shell">
      <div
        className={`custdash-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Sidebar */}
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
                  onClick={() => handleSelectTab(item.id)}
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
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={18} />
            <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="custdash-main">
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
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </header>

        <main className="custdash-content">
          {dataError && (
            <div className="custdash-alert error" role="alert">
              <AlertCircle size={16} />
              <span>{dataError}</span>
            </div>
          )}

          {/* 1. Welcome Section & 6. Prominent Browse Services Button */}
          <section className="custdash-welcome" aria-label="Welcome">
            <div>
              <span className="custdash-welcome-badge">
                <Shield size={13} />
                <span>Verified Customer Session</span>
              </span>
              <h1>Welcome back, {user?.fullName || "Customer"}</h1>
              <p>
                Manage your HireHaat profile, saved service addresses, and account
                security from one place.
              </p>
            </div>
            <Link to="/" className="custdash-browse-btn">
              <span>Browse Services</span>
              <ArrowRight size={17} />
            </Link>
          </section>

          {/* 2. Account Overview */}
          <section className="custdash-overview-grid" aria-label="Account Overview">
            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Email Address</span>
                <span className="custdash-stat-icon">
                  <Mail size={15} />
                </span>
              </div>
              <div className="custdash-stat-value">{user?.email || "—"}</div>
            </div>

            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Phone Number</span>
                <span className="custdash-stat-icon">
                  <Phone size={15} />
                </span>
              </div>
              <div className="custdash-stat-value">{user?.phone || "—"}</div>
            </div>

            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Account Role</span>
                <span className="custdash-stat-icon">
                  <User size={15} />
                </span>
              </div>
              <div className="custdash-stat-value" style={{ textTransform: "capitalize" }}>
                {user?.role || "customer"}
              </div>
            </div>

            <div className="custdash-stat-card">
              <div className="custdash-stat-head">
                <span>Email Verification</span>
                <span className="custdash-stat-icon">
                  <Shield size={15} />
                </span>
              </div>
              <span
                className={`custdash-pill ${
                  user?.isEmailVerified ? "verified" : "unverified"
                }`}
              >
                {user?.isEmailVerified ? (
                  <>
                    <CheckCircle2 size={13} />
                    <span>Verified</span>
                  </>
                ) : (
                  <>
                    <AlertCircle size={13} />
                    <span>Not Verified</span>
                  </>
                )}
              </span>
            </div>
          </section>

          {/* 3. Profile Information Card */}
          {showProfileSection && (
            <section className="custdash-card" aria-label="Profile Information">
              <div className="custdash-card-header">
                <div>
                  <h2 className="custdash-card-title">Profile Information</h2>
                  <p className="custdash-card-sub">
                    Keep your contact name and phone number up to date for bookings.
                  </p>
                </div>
                {!isEditingProfile && (
                  <button
                    type="button"
                    className="custdash-btn-secondary"
                    onClick={() => {
                      setProfileForm({
                        fullName: user?.fullName || "",
                        phone: user?.phone || "",
                      });
                      setProfileFeedback({ type: "", text: "" });
                      setIsEditingProfile(true);
                    }}
                  >
                    <Edit3 size={14} />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>

              {profileFeedback.text && (
                <div className={`custdash-alert ${profileFeedback.type}`} role="status">
                  {profileFeedback.type === "success" ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertCircle size={16} />
                  )}
                  <span>{profileFeedback.text}</span>
                </div>
              )}

              {isEditingProfile ? (
                <form className="custdash-form" onSubmit={handleProfileSave}>
                  <div className="custdash-form-grid">
                    <div className="custdash-field">
                      <label htmlFor="profile-fullname">Full Name</label>
                      <input
                        id="profile-fullname"
                        type="text"
                        value={profileForm.fullName}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, fullName: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="custdash-field">
                      <label htmlFor="profile-phone">Phone Number</label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>
                  <div className="custdash-form-actions">
                    <button
                      type="submit"
                      className="custdash-btn-primary"
                      disabled={profileSaving}
                    >
                      {profileSaving ? "Saving..." : "Save Changes"}
                    </button>
                    <button
                      type="button"
                      className="custdash-btn-secondary"
                      onClick={() => {
                        setIsEditingProfile(false);
                        setProfileFeedback({ type: "", text: "" });
                      }}
                      disabled={profileSaving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="custdash-info-grid">
                  <div className="custdash-info-box">
                    <span className="custdash-info-label">Full Name</span>
                    <span className="custdash-info-value">{user?.fullName || "—"}</span>
                  </div>
                  <div className="custdash-info-box">
                    <span className="custdash-info-label">Phone Number</span>
                    <span className="custdash-info-value">{user?.phone || "—"}</span>
                  </div>
                  <div className="custdash-info-box">
                    <span className="custdash-info-label">Email Address</span>
                    <span className="custdash-info-value">{user?.email || "—"}</span>
                  </div>
                  <div className="custdash-info-box">
                    <span className="custdash-info-label">Member Since</span>
                    <span className="custdash-info-value">{formattedMemberSince}</span>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 4. Address Management Section */}
          {showAddressSection && (
            <section className="custdash-card" aria-label="Address Management">
              <div className="custdash-card-header">
                <div>
                  <h2 className="custdash-card-title">My Addresses</h2>
                  <p className="custdash-card-sub">
                    Manage your saved home or work locations for doorstep services.
                  </p>
                </div>
                {!showAddressForm && (
                  <button
                    type="button"
                    className="custdash-btn-primary"
                    onClick={openAddAddress}
                  >
                    <Plus size={15} />
                    <span>Add Address</span>
                  </button>
                )}
              </div>

              {addressFeedback.text && (
                <div className={`custdash-alert ${addressFeedback.type}`} role="status">
                  {addressFeedback.type === "success" ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertCircle size={16} />
                  )}
                  <span>{addressFeedback.text}</span>
                </div>
              )}

              {showAddressForm && (
                <form className="custdash-form" onSubmit={handleAddressSave}>
                  <div className="custdash-form-grid">
                    <div className="custdash-field">
                      <label htmlFor="addr-label">Label</label>
                      <select
                        id="addr-label"
                        value={addressForm.label}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, label: e.target.value }))
                        }
                      >
                        <option value="Home">Home</option>
                        <option value="Work">Work</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="custdash-field">
                      <label htmlFor="addr-house">House / Flat Number</label>
                      <input
                        id="addr-house"
                        type="text"
                        value={addressForm.houseNumber}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, houseNumber: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="custdash-field full">
                      <label htmlFor="addr-street">Street / Locality</label>
                      <input
                        id="addr-street"
                        type="text"
                        value={addressForm.street}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, street: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="custdash-field">
                      <label htmlFor="addr-city">City</label>
                      <input
                        id="addr-city"
                        type="text"
                        value={addressForm.city}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, city: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="custdash-field">
                      <label htmlFor="addr-state">State</label>
                      <input
                        id="addr-state"
                        type="text"
                        value={addressForm.state}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, state: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="custdash-field">
                      <label htmlFor="addr-pincode">PIN Code</label>
                      <input
                        id="addr-pincode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={addressForm.pincode}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, pincode: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="custdash-field">
                      <label htmlFor="addr-landmark">Landmark (Optional)</label>
                      <input
                        id="addr-landmark"
                        type="text"
                        value={addressForm.landmark}
                        onChange={(e) =>
                          setAddressForm((prev) => ({ ...prev, landmark: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <label className="custdash-checkbox">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefault}
                      onChange={(e) =>
                        setAddressForm((prev) => ({ ...prev, isDefault: e.target.checked }))
                      }
                    />
                    <span>Set as default service address</span>
                  </label>

                  <div className="custdash-form-actions">
                    <button
                      type="submit"
                      className="custdash-btn-primary"
                      disabled={addressSaving}
                    >
                      {addressSaving
                        ? "Saving..."
                        : editingAddressId
                          ? "Update Address"
                          : "Save Address"}
                    </button>
                    <button
                      type="button"
                      className="custdash-btn-secondary"
                      onClick={() => {
                        setShowAddressForm(false);
                        setEditingAddressId(null);
                      }}
                      disabled={addressSaving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {isLoadingData ? (
                <div className="custdash-empty">Loading saved addresses...</div>
              ) : addresses.length === 0 ? (
                <div className="custdash-empty">
                  No addresses saved yet. Add your first service address to speed up future
                  bookings.
                </div>
              ) : (
                <div className="custdash-address-list">
                  {addresses.map((addr) => (
                    <article
                      key={addr._id}
                      className={`custdash-address-card ${addr.isDefault ? "is-default" : ""}`}
                    >
                      <div>
                        <div className="custdash-address-top">
                          <span className="custdash-address-label">{addr.label || "Home"}</span>
                          {addr.isDefault && (
                            <span className="custdash-pill default">Default</span>
                          )}
                        </div>
                        <p className="custdash-address-lines" style={{ marginTop: 8 }}>
                          {addr.houseNumber}, {addr.street}
                          {addr.landmark ? `, Near ${addr.landmark}` : ""}
                          <br />
                          {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                      </div>

                      <div className="custdash-address-actions">
                        <button
                          type="button"
                          className="custdash-btn-secondary"
                          onClick={() => openEditAddress(addr)}
                        >
                          <Edit3 size={13} />
                          <span>Edit</span>
                        </button>
                        {!addr.isDefault && (
                          <button
                            type="button"
                            className="custdash-btn-secondary"
                            onClick={() => handleSetDefaultAddress(addr)}
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          className="custdash-btn-danger"
                          onClick={() => handleDeleteAddress(addr._id)}
                          disabled={deletingAddressId === addr._id}
                        >
                          <Trash2 size={13} />
                          <span>
                            {deletingAddressId === addr._id ? "Deleting..." : "Delete"}
                          </span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 5. Account Security Section */}
          {showSecuritySection && (
            <section className="custdash-card" aria-label="Account Security">
              <div className="custdash-card-header">
                <div>
                  <h2 className="custdash-card-title">Account Security</h2>
                  <p className="custdash-card-sub">
                    Review your verification state, account standing, and session controls.
                  </p>
                </div>
              </div>

              {resetFeedback.text && (
                <div className={`custdash-alert ${resetFeedback.type}`} role="status">
                  {resetFeedback.type === "success" ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertCircle size={16} />
                  )}
                  <span>{resetFeedback.text}</span>
                </div>
              )}

              <div className="custdash-security-row">
                <div>
                  <div className="custdash-security-title">Email Verification Status</div>
                  <div className="custdash-security-desc">
                    {user?.isEmailVerified
                      ? `Your email (${user.email}) is verified.`
                      : `Your email (${user?.email || "—"}) is currently not verified.`}
                  </div>
                </div>
                <span
                  className={`custdash-pill ${
                    user?.isEmailVerified ? "verified" : "unverified"
                  }`}
                >
                  {user?.isEmailVerified ? "Verified" : "Not Verified"}
                </span>
              </div>

              <div className="custdash-security-row">
                <div>
                  <div className="custdash-security-title">Account Status</div>
                  <div className="custdash-security-desc">
                    Current standing for your HireHaat customer account.
                  </div>
                </div>
                <span className="custdash-pill verified" style={{ textTransform: "capitalize" }}>
                  {user?.accountStatus || "active"}
                </span>
              </div>

              <div className="custdash-security-row">
                <div>
                  <div className="custdash-security-title">Password Reset</div>
                  <div className="custdash-security-desc">
                    Request a password reset link to {user?.email || "your registered email"}.
                  </div>
                </div>
                <button
                  type="button"
                  className="custdash-btn-secondary"
                  onClick={handleRequestPasswordReset}
                  disabled={resetSending || !user?.email}
                >
                  {resetSending ? "Sending link..." : "Send Reset Link"}
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
