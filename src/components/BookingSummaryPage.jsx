import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  MapPin,
  Navigation,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  CreditCard,
  Zap,
  User,
  Phone,
  Clock,
  Star,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  Info,
} from "lucide-react";
import { getRegisteredHomemakers } from "../authService.js";
import { SiteFooter } from "./HomeSections.jsx";
import "./BookingSummaryPage.css";

// Reverse Geocoding helper using OpenStreetMap Nominatim
async function reverseGeocode(latitude, longitude) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      {
        headers: {
          "Accept-Language": "en",
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);
    if (!response.ok) throw new Error("Reverse geocoding unavailable");
    const data = await response.json();
    if (data && data.display_name) {
      const a = data.address || {};
      const parts = [
        a.house_number,
        a.road || a.pedestrian || a.street,
        a.suburb || a.neighbourhood || a.residential,
        a.city || a.town || a.county,
        a.state,
        a.postcode,
      ].filter(Boolean);
      return parts.length >= 2 ? parts.join(", ") : data.display_name;
    }
  } catch (err) {
    console.warn("Reverse geocode request failed or timed out", err);
  }
  return `Current Location (Near Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)})`;
}

export default function BookingSummaryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderIdParam = searchParams.get("orderId");

  // Cart & Customer states
  const [cartItems, setCartItems] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");

  // Location tracking states
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [locationSuccess, setLocationSuccess] = useState(false);

  // Booking & Connection simulation states
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [connectionStage, setConnectionStage] = useState("idle"); // idle | finding | connecting | connected
  const [assignedHomemaker, setAssignedHomemaker] = useState(null);

  // Load existing session or order on mount
  useEffect(() => {
    // 1. Sync logged in user if available
    try {
      const rawUser = localStorage.getItem("homemaker_user");
      if (rawUser) {
        const user = JSON.parse(rawUser);
        if (user.fullName || user.name) setCustomerName(user.fullName || user.name);
        if (user.phone) setCustomerPhone(user.phone);
      }
    } catch {
      // ignore
    }

    // 2. Check if reviewing a recently confirmed order
    if (orderIdParam) {
      try {
        const storedOrders = localStorage.getItem("homemaker_orders");
        if (storedOrders) {
          const list = JSON.parse(storedOrders);
          const found = list.find((o) => o.id === orderIdParam);
          if (found) {
            setConfirmedBooking(found);
            setCustomerName(found.customerName || "");
            setCustomerPhone(found.customerPhone || "");
            setCustomerAddress(found.customerAddress || "");
            setCartItems(found.items || []);
            setTotalPrice(found.total || 0);
            if (found.assignedHomemaker) {
              setAssignedHomemaker(found.assignedHomemaker);
              setConnectionStage("connected");
            } else {
              triggerConnectionSimulation(found);
            }
            return;
          }
        }
      } catch {
        // ignore
      }
    }

    // 3. Otherwise read active cart from localStorage
    try {
      const rawCart = localStorage.getItem("homemaker_cart_state");
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (parsed.items && parsed.items.length > 0) {
          setCartItems(parsed.items);
          setTotalPrice(parsed.total || 0);
          return;
        }
      }
    } catch {
      // ignore
    }

    // 4. Default demo items if none present so the page is fully interactive
    const demoItems = [
      { id: "srv_demo_1", name: "Deep Home Kitchen Sanitization", quantity: 1, subtotal: 899 },
      { id: "srv_demo_2", name: "Complete Bathroom Deep Cleaning", quantity: 1, subtotal: 649 },
    ];
    setCartItems(demoItems);
    setTotalPrice(1548);
  }, [orderIdParam]);

  // Handle Geolocation API tracking
  const handleGetCurrentLocation = () => {
    setLocationError("");
    setLocationSuccess(false);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser. Please enter your address manually.");
      return;
    }

    setIsLocating(true);

    const options = {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 30000,
    };

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const readableAddress = await reverseGeocode(latitude, longitude);
          setCustomerAddress(readableAddress);
          setLocationSuccess(true);
        } catch {
          setCustomerAddress(`Near Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`);
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        setIsLocating(false);
        let msg = "Could not retrieve your current location. Please enter your address manually.";
        if (error.code === error.PERMISSION_DENIED) {
          msg = "Location access was denied. Please allow location permissions in your browser or type your address below.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = "Location information is currently unavailable. Please enter your address manually.";
        } else if (error.code === error.TIMEOUT) {
          msg = "Location request timed out. Please try again or type your address manually.";
        }
        setLocationError(msg);
      },
      options
    );
  };

  // Trigger the realistic Homemaker connection simulation
  const triggerConnectionSimulation = (order) => {
    setConnectionStage("finding");

    // Select a registered homemaker from the database or initial seed
    const registered = getRegisteredHomemakers();
    const candidate = registered[0] || {
      id: "hm_lakshmi",
      name: "Lakshmi Devi",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80",
      category: "Home Cleaning & Deep Care",
      experience: "4.9 ★ (420+ services · 6 yrs exp)",
      contact: "+91 98765 41230",
      status: "Verified & Assigned",
    };

    // Transition to Connecting after 1.8 seconds
    setTimeout(() => {
      setConnectionStage("connecting");
    }, 1800);

    // Transition to Connected after 3.6 seconds
    setTimeout(() => {
      setConnectionStage("connected");
      setAssignedHomemaker(candidate);

      // Persist assigned homemaker with the order in localStorage
      if (order?.id) {
        try {
          const stored = localStorage.getItem("homemaker_orders");
          if (stored) {
            const list = JSON.parse(stored);
            const updated = list.map((o) =>
              o.id === order.id ? { ...o, assignedHomemaker: candidate } : o
            );
            localStorage.setItem("homemaker_orders", JSON.stringify(updated));
          }
        } catch {
          // ignore
        }
      }
    }, 3600);
  };

  // Place booking action
  const handleConfirmBooking = (paymentMethod) => {
    if (!customerName.trim()) {
      setLocationError("Please enter your full name.");
      return;
    }
    if (!customerPhone.trim()) {
      setLocationError("Please enter your contact phone number.");
      return;
    }
    if (!customerAddress.trim()) {
      setLocationError("Please provide your service delivery address.");
      return;
    }

    setIsSubmittingBooking(true);
    setLocationError("");

    const newOrder = {
      id: `HM-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      bookingType: paymentMethod,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      items: cartItems,
      total: totalPrice,
      status: "In Progress",
      statusNote: `${paymentMethod} booking confirmed. Service agent assignment in progress.`,
      createdTimestamp: Date.now(),
    };

    // Save to master orders list
    try {
      const stored = localStorage.getItem("homemaker_orders");
      const existing = stored ? JSON.parse(stored) : [];
      localStorage.setItem("homemaker_orders", JSON.stringify([newOrder, ...existing]));
    } catch {
      // ignore
    }

    // Reset cart in storage
    try {
      localStorage.removeItem("homemaker_cart_state");
    } catch {
      // ignore
    }

    setConfirmedBooking(newOrder);
    setIsSubmittingBooking(false);
    triggerConnectionSimulation(newOrder);
  };

  return (
    <div className="booking-summary-page">
      <main className="booking-summary-container">
        {/* Navigation Breadcrumb */}
        <div className="booking-summary-back">
          <Link to="/services" className="booking-back-link">
            <ArrowLeft size={16} />
            <span>Back to Services</span>
          </Link>
        </div>

        {/* Section Heading */}
        <div className="booking-summary-header">
          <h1 className="booking-summary-title">Booking Summary</h1>
          <p className="booking-summary-subtitle">
            Review your selected services, confirm your service address, and connect with your assigned homemaker.
          </p>
        </div>

        <div className="booking-summary-layout">
          {/* Left Column: Services & Address Form */}
          <div className="booking-summary-left">
            {/* 1. Selected Services Box */}
            <div className="summary-card">
              <div className="summary-card-header">
                <ShoppingBag size={20} className="summary-card-icon" />
                <h2>Selected Services ({cartItems.reduce((acc, it) => acc + (it.quantity || 1), 0)})</h2>
              </div>

              <div className="summary-items-list">
                {cartItems.map((item, idx) => (
                  <div className="summary-item-row" key={item.id || idx}>
                    <div className="summary-item-meta">
                      <span className="summary-item-qty">{item.quantity || 1}×</span>
                      <span className="summary-item-name">{item.name}</span>
                    </div>
                    <span className="summary-item-price">
                      ₹{(item.subtotal || item.price || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="summary-bill-divider" />
              <div className="summary-total-row">
                <span>Estimated Total:</span>
                <strong className="summary-total-amt">₹{totalPrice.toLocaleString("en-IN")}</strong>
              </div>
            </div>

            {/* 2. Service Address Section with Geolocation Tracking */}
            <div className="summary-card">
              <div className="summary-card-header">
                <MapPin size={20} className="summary-card-icon" />
                <h2>Service Address</h2>
              </div>

              <p className="summary-card-desc">
                Provide the exact residential address where the homemaker will deliver the service.
              </p>

              {/* Geolocation Button */}
              <div className="summary-location-action">
                <button
                  type="button"
                  className={`btn-use-location ${isLocating ? "btn-locating" : ""}`}
                  onClick={handleGetCurrentLocation}
                  disabled={isLocating}
                >
                  {isLocating ? (
                    <>
                      <Loader2 size={16} className="btn-spinner" />
                      <span>Detecting Your GPS Location...</span>
                    </>
                  ) : (
                    <>
                      <Navigation size={16} />
                      <span>Use My Current Location</span>
                    </>
                  )}
                </button>
                <span className="location-action-note">
                  (Click to auto-populate address using browser Geolocation)
                </span>
              </div>

              {locationSuccess && (
                <div className="summary-alert-success">
                  <CheckCircle2 size={16} />
                  <span>Current location successfully detected and converted into a readable address!</span>
                </div>
              )}

              {locationError && (
                <div className="summary-alert-error">
                  <AlertCircle size={16} />
                  <span>{locationError}</span>
                </div>
              )}

              {/* Address Form Inputs */}
              <div className="summary-form-fields">
                <div className="summary-input-group">
                  <label htmlFor="customerName">
                    Full Name <span className="hm-req">*</span>
                  </label>
                  <div className="summary-input-wrap">
                    <User size={16} className="summary-field-icon" />
                    <input
                      id="customerName"
                      type="text"
                      placeholder="e.g. Sushaanth Hari"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="summary-input-group">
                  <label htmlFor="customerPhone">
                    Contact Phone Number <span className="hm-req">*</span>
                  </label>
                  <div className="summary-input-wrap">
                    <Phone size={16} className="summary-field-icon" />
                    <input
                      id="customerPhone"
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>
                </div>

                <div className="summary-input-group">
                  <label htmlFor="customerAddress">
                    Service Delivery Address <span className="hm-req">*</span>
                  </label>
                  <div className="summary-input-wrap summary-textarea-wrap">
                    <MapPin size={16} className="summary-field-icon summary-textarea-icon" />
                    <textarea
                      id="customerAddress"
                      rows={3}
                      placeholder="House No, Building/Apartment, Street Name, Area, City and Pincode"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                    />
                  </div>
                  <span className="summary-input-help">
                    You can edit the auto-detected address above to add specific door numbers or landmarks.
                  </span>
                </div>
              </div>

              {/* Booking Action Buttons */}
              {!confirmedBooking && (
                <div className="summary-booking-actions">
                  <button
                    type="button"
                    className="btn-pay-online"
                    disabled={isSubmittingBooking}
                    onClick={() => handleConfirmBooking("Pay Online")}
                  >
                    <CreditCard size={18} />
                    <span>Pay Online (₹{totalPrice.toLocaleString("en-IN")})</span>
                  </button>
                  <button
                    type="button"
                    className="btn-instant-booking"
                    disabled={isSubmittingBooking}
                    onClick={() => handleConfirmBooking("Instant Booking")}
                  >
                    <Zap size={18} />
                    <span>Instant Booking</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Homemaker Agent Connection Simulation */}
          <div className="booking-summary-right">
            <div className="summary-card homemaker-connection-card">
              <div className="summary-card-header">
                <ShieldCheck size={20} className="summary-card-icon" />
                <h2>Homemaker Agent Connection</h2>
              </div>

              <div className="homemaker-simulation-badge">
                <span className="pulse-dot" />
                <span>Live Dispatch Simulation</span>
              </div>

              {/* State 1: Finding an available homemaker */}
              {connectionStage === "finding" && (
                <div className="connection-state-finding">
                  <div className="radar-spinner">
                    <div className="radar-circle-outer" />
                    <div className="radar-circle-inner" />
                    <Loader2 size={32} className="radar-core-icon" />
                  </div>
                  <h3 className="connection-title">Finding an available homemaker...</h3>
                  <p className="connection-desc">
                    Scanning verified nearby professionals specializing in your requested home services.
                  </p>
                </div>
              )}

              {/* State 2: Connecting with a homemaker */}
              {connectionStage === "connecting" && (
                <div className="connection-state-connecting">
                  <div className="connecting-pulse-box">
                    <div className="connecting-ring" />
                    <Zap size={30} className="connecting-zap-icon" />
                  </div>
                  <h3 className="connection-title">Connecting with a homemaker...</h3>
                  <p className="connection-desc">
                    Routing your service address and schedule details to the best-rated available partner.
                  </p>
                </div>
              )}

              {/* State 3: Homemaker Connected */}
              {connectionStage === "connected" && assignedHomemaker && (
                <div className="connection-state-connected">
                  <div className="connected-status-pill">
                    <CheckCircle2 size={16} />
                    <span>Homemaker Connected</span>
                  </div>

                  {/* Profile Card */}
                  <div className="homemaker-profile-card">
                    <div className="homemaker-profile-header">
                      <img
                        src={assignedHomemaker.avatar}
                        alt={assignedHomemaker.name}
                        className="homemaker-avatar-img"
                      />
                      <div className="homemaker-profile-meta">
                        <h4 className="homemaker-name">{assignedHomemaker.name}</h4>
                        <span className="homemaker-category">{assignedHomemaker.category}</span>
                        <div className="homemaker-rating-row">
                          <Star size={14} className="star-icon" fill="#DDB52F" />
                          <span>{assignedHomemaker.experience || "4.9 ★ Rating · 5+ yrs exp"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="homemaker-detail-rows">
                      <div className="hm-detail-row">
                        <span>Connection Status:</span>
                        <strong className="status-badge-active">Assigned &amp; Active</strong>
                      </div>
                      <div className="hm-detail-row">
                        <span>Service Coordination:</span>
                        <span>{assignedHomemaker.contact || "+91 98765 41230"}</span>
                      </div>
                    </div>

                    <div className="homemaker-assigned-confirmation">
                      <CheckCircle2 size={16} className="confirmation-check" />
                      <p>
                        Homemaker <strong>{assignedHomemaker.name}</strong> has been successfully assigned to your service request!
                      </p>
                    </div>
                  </div>

                  {confirmedBooking && (
                    <div className="booking-confirmed-box">
                      <div className="confirmed-order-id-row">
                        <span>Order Reference:</span>
                        <strong>{confirmedBooking.id}</strong>
                      </div>
                      <button
                        type="button"
                        className="btn-track-assigned-order"
                        onClick={() => navigate(`/track-order?id=${confirmedBooking.id}`)}
                      >
                        Track Service Order Status
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* State 4: Idle state before booking confirmation */}
              {connectionStage === "idle" && (
                <div className="connection-state-idle">
                  <div className="idle-illustration">
                    <User size={36} />
                  </div>
                  <h3 className="connection-title">Ready for Homemaker Matching</h3>
                  <p className="connection-desc">
                    When you confirm your booking, our system will immediately connect you with a verified, top-rated local homemaker.
                  </p>
                  <button
                    type="button"
                    className="btn-test-simulation"
                    onClick={() => triggerConnectionSimulation({ id: `HM-DEMO-${Date.now().toString().slice(-4)}` })}
                  >
                    Simulate Homemaker Match
                  </button>
                </div>
              )}

              <div className="simulation-disclaimer">
                <Info size={13} />
                <span>
                  Demonstration mode: Real-time agent dispatch simulation for HomeMaker customer experience.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
