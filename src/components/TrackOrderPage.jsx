import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Trash2,
  X,
  CreditCard,
  MapPin,
  Calendar,
  Eye,
  Info,
} from "lucide-react";
import { SiteFooter } from "./HomeSections.jsx";
import "./TrackOrderPage.css";

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get("id") || "";
  const [orderIdInput, setOrderIdInput] = useState(initialId);
  const [searchedId, setSearchedId] = useState(initialId);
  const [orderData, setOrderData] = useState(null);
  const [hasSearched, setHasSearched] = useState(Boolean(initialId));

  // Order History state
  const [orderHistory, setOrderHistory] = useState([]);
  const [selectedHistoryOrder, setSelectedHistoryOrder] = useState(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Scroll to #my-orders if targeted, or top
  useEffect(() => {
    if (window.location.hash === "#my-orders") {
      setTimeout(() => {
        const el = document.getElementById("my-orders");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  // Sync current user and load order history
  const loadHistory = () => {
    let user = null;
    try {
      const stored = localStorage.getItem("homemaker_user");
      if (stored) user = JSON.parse(stored);
    } catch {
      user = null;
    }
    setCurrentUser(user);

    try {
      let list = [];
      if (user?.email) {
        const userKey = `homemaker_orders_${user.email.toLowerCase().trim()}`;
        const userStored = localStorage.getItem(userKey);
        if (userStored) {
          list = JSON.parse(userStored);
        } else {
          // Fallback to master orders matching email
          const master = localStorage.getItem("homemaker_orders");
          if (master) {
            const allOrders = JSON.parse(master);
            list = allOrders.filter(
              (o) =>
                o.userEmail &&
                o.userEmail.toLowerCase().trim() === user.email.toLowerCase().trim()
            );
          }
        }
      } else {
        // Guest user: show session orders
        const master = localStorage.getItem("homemaker_orders");
        if (master) {
          list = JSON.parse(master).filter((o) => !o.userEmail);
        }
      }

      // Deduplicate by ID
      const seen = new Set();
      const deduped = [];
      for (const item of list) {
        if (item && item.id && !seen.has(item.id)) {
          seen.add(item.id);
          deduped.push(item);
        }
      }
      setOrderHistory(deduped);
    } catch {
      setOrderHistory([]);
    }
  };

  useEffect(() => {
    loadHistory();

    const handleAuthChange = () => loadHistory();
    window.addEventListener("storage", handleAuthChange);
    window.addEventListener("homemaker_auth_change", handleAuthChange);

    return () => {
      window.removeEventListener("storage", handleAuthChange);
      window.removeEventListener("homemaker_auth_change", handleAuthChange);
    };
  }, []);

  const lookupOrder = (id) => {
    const trimmedId = id.trim().toUpperCase();
    setSearchedId(trimmedId);
    setHasSearched(true);

    if (!trimmedId) {
      setOrderData(null);
      return;
    }

    try {
      const stored = localStorage.getItem("homemaker_orders");
      const orders = stored ? JSON.parse(stored) : [];
      const match = orders.find(
        (o) => o.id && o.id.toUpperCase() === trimmedId
      );
      setOrderData(match || null);
    } catch {
      setOrderData(null);
    }
  };

  useEffect(() => {
    if (initialId) {
      lookupOrder(initialId);
    }
  }, [initialId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    lookupOrder(orderIdInput);
  };

  // Clear All confirmation logic
  const handleConfirmClearAll = () => {
    if (currentUser?.email) {
      const userKey = `homemaker_orders_${currentUser.email.toLowerCase().trim()}`;
      try {
        localStorage.removeItem(userKey);
      } catch {
        // ignore
      }
    } else {
      // Guest orders clear from local view
      try {
        const master = localStorage.getItem("homemaker_orders");
        if (master) {
          const kept = JSON.parse(master).filter((o) => Boolean(o.userEmail));
          localStorage.setItem("homemaker_orders", JSON.stringify(kept));
        }
      } catch {
        // ignore
      }
    }
    setOrderHistory([]);
    setShowClearModal(false);
  };

  return (
    <div className="track-order-page">
      <main className="track-order-main">
        <header className="track-order-header">
          <h1 className="track-order-title">Track Your Order</h1>
          <p className="track-order-subtitle">
            Stay updated on the progress of your booked home services. Enter your Order ID below to view live status.
          </p>
        </header>

        {/* 1. Search Input Box */}
        <section className="track-order-search-card" aria-label="Search order form">
          <form className="track-order-form" onSubmit={handleSubmit}>
            <div className="track-order-input-wrap">
              <Search className="track-order-input-icon" size={20} />
              <input
                className="track-order-input"
                type="text"
                placeholder="Enter Order ID (e.g. HM-68241)"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                aria-label="Order ID"
              />
            </div>
            <button className="track-order-btn" type="submit">
              Track Order
            </button>
          </form>
        </section>

        {/* 2. Results Display */}
        {hasSearched && orderData && (
          <section className="track-result-card" aria-label="Order details">
            <div className="track-result-header">
              <div>
                <p className="track-result-id-label">HomeMaker Order</p>
                <h2 className="track-result-id">{orderData.id}</h2>
              </div>
              <div className="track-status-pill">
                <CheckCircle2 size={16} color="#173F30" />
                <span>{orderData.status || "Order Confirmed"}</span>
              </div>
            </div>

            {/* Progress visual steps */}
            <div className="track-progress">
              <div className="track-progress-step track-progress-step-done">
                <div className="track-progress-dot">✓</div>
                <p className="track-progress-label">Order Received</p>
                <p className="track-progress-desc">{orderData.createdAt || "Just now"}</p>
              </div>

              <div className="track-progress-step track-progress-step-active">
                <div className="track-progress-dot">2</div>
                <p className="track-progress-label">Technician Match</p>
                <p className="track-progress-desc">Allocating professional</p>
              </div>

              <div className="track-progress-step">
                <div className="track-progress-dot">3</div>
                <p className="track-progress-label">Service Execution</p>
                <p className="track-progress-desc">{orderData.customerDate || "Scheduled Date"}</p>
              </div>
            </div>

            {/* Information Grid */}
            <div className="track-info-grid">
              <div className="track-info-block">
                <p className="track-info-label">Customer Name</p>
                <p className="track-info-value">{orderData.customerName || "Customer"}</p>
              </div>
              <div className="track-info-block">
                <p className="track-info-label">Contact Phone</p>
                <p className="track-info-value">{orderData.customerPhone || "Not provided"}</p>
              </div>
              <div className="track-info-block">
                <p className="track-info-label">Service Address</p>
                <p className="track-info-value">{orderData.customerAddress || "Home address"}</p>
              </div>
              <div className="track-info-block">
                <p className="track-info-label">Booking Type</p>
                <p className="track-info-value">{orderData.bookingType || "Standard"}</p>
              </div>
            </div>

            {/* Items List */}
            <div className="track-items-list">
              <h3 className="track-items-title">Booked Services</h3>
              {orderData.items &&
                orderData.items.map((item, idx) => (
                  <div className="track-item-row" key={idx}>
                    <span>
                      <strong>{item.name}</strong> × {item.quantity}
                    </span>
                    <span>₹{Number(item.subtotal || item.price * item.quantity || 0).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              <div className="track-item-total-row">
                <span>Total Amount</span>
                <span>₹{Number(orderData.total || 0).toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Honest status note */}
            <div className="track-backend-notice">
              <Clock size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
              <div>
                <strong>Local Session Confirmation:</strong> This order was recorded in your session. Our customer support coordinator will contact you directly before technician arrival.
              </div>
            </div>
          </section>
        )}

        {hasSearched && !orderData && (
          <section className="track-empty-card" aria-label="No order found">
            <AlertCircle className="track-empty-icon" size={44} />
            <h2 className="track-empty-title">No Order Found</h2>
            <p className="track-empty-desc">
              We couldn&apos;t find an active order with ID <strong>&ldquo;{searchedId}&rdquo;</strong>.
              <br /><br />
              Orders placed in this browser session (via Instant Booking or Pay Online) are saved and can be tracked using their generated Order ID.
            </p>
            <div className="track-empty-actions">
              <Link to="/services" className="track-action-link">
                <ArrowLeft size={16} />
                Explore Services &amp; Book
              </Link>
            </div>
          </section>
        )}

        {/* 3. My Order History Section (Task 5, 6, 7) */}
        <section className="order-history-section" id="my-orders" aria-label="My Order History">
          <div className="order-history-header">
            <div>
              <h2 className="order-history-title">My Order History</h2>
              <p className="order-history-subtitle">
                {currentUser
                  ? `Logged in as ${currentUser.email}. Showing your completed bookings.`
                  : "View your completed home service bookings."}
              </p>
            </div>
            {orderHistory.length > 0 && (
              <button
                type="button"
                className="order-history-clear-btn"
                onClick={() => setShowClearModal(true)}
                title="Clear order history"
              >
                <Trash2 size={16} />
                <span>Clear All</span>
              </button>
            )}
          </div>

          {orderHistory.length === 0 ? (
            <div className="order-history-empty">
              <Package size={44} className="order-history-empty-icon" />
              <h3>No previous orders found</h3>
              <p>Your completed bookings will appear here.</p>
              <Link to="/services" className="order-history-browse-btn">
                Browse Services
              </Link>
            </div>
          ) : (
            <div className="order-history-grid">
              {orderHistory.map((order) => (
                <article className="order-history-card" key={order.id}>
                  <div className="order-history-card-top">
                    <div>
                      <span className="order-history-card-id">{order.id}</span>
                      <p className="order-history-card-date">
                        <Calendar size={13} />
                        <span>{order.createdAt || "Recent booking"}</span>
                      </p>
                    </div>
                    <span className="order-history-status-badge">
                      {order.status?.split("(")[0]?.trim() || "Confirmed"}
                    </span>
                  </div>

                  <div className="order-history-card-body">
                    <p className="order-history-services-summary">
                      <strong>Services: </strong>
                      {order.items?.map((it) => `${it.name} (${it.quantity}×)`).join(", ") || "Home Service"}
                    </p>

                    <div className="order-history-card-meta">
                      <div className="order-history-meta-item">
                        <span className="order-history-meta-label">Payment</span>
                        <span className="order-history-meta-val">
                          {order.bookingType === "Pay Online" ? "Online (Pending)" : "Cash / Instant"}
                        </span>
                      </div>
                      <div className="order-history-meta-item">
                        <span className="order-history-meta-label">Total Amount</span>
                        <span className="order-history-meta-price">
                          ₹{Number(order.total || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="order-history-card-actions">
                    <button
                      type="button"
                      className="order-history-btn-details"
                      onClick={() => setSelectedHistoryOrder(order)}
                    >
                      <Eye size={15} />
                      <span>View Details</span>
                    </button>
                    <button
                      type="button"
                      className="order-history-btn-track"
                      onClick={() => {
                        setOrderIdInput(order.id);
                        lookupOrder(order.id);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      <Search size={15} />
                      <span>Track</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 4. Clear All Confirmation Modal (Task 6) */}
        {showClearModal && (
          <div
            className="order-dialog-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-dialog-title"
          >
            <div className="order-dialog-card">
              <h3 id="clear-dialog-title" className="order-dialog-title">
                Are you sure you want to clear all order history?
              </h3>
              <p className="order-dialog-desc">
                This will remove your previous orders from the displayed history. Active bookings in the system will remain valid and trackable by Order ID.
              </p>
              <div className="order-dialog-actions">
                <button
                  type="button"
                  className="order-dialog-btn-cancel"
                  onClick={() => setShowClearModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="order-dialog-btn-confirm"
                  onClick={handleConfirmClearAll}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. View Order Details Modal (Task 7) */}
        {selectedHistoryOrder && (
          <div
            className="order-dialog-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-dialog-title"
            onClick={() => setSelectedHistoryOrder(null)}
          >
            <div
              className="order-dialog-card order-details-dialog-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="order-details-modal-header">
                <div>
                  <span className="order-modal-tag">Booking Breakdown</span>
                  <h3 id="details-dialog-title" className="order-details-modal-title">
                    Order {selectedHistoryOrder.id}
                  </h3>
                </div>
                <button
                  type="button"
                  className="order-details-modal-close"
                  onClick={() => setSelectedHistoryOrder(null)}
                  aria-label="Close details"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="order-details-modal-body">
                <div className="order-details-info-row">
                  <div>
                    <span className="order-details-label">Booking Date</span>
                    <p className="order-details-value">{selectedHistoryOrder.createdAt || "N/A"}</p>
                  </div>
                  <div>
                    <span className="order-details-label">Status</span>
                    <p className="order-details-value" style={{ color: "#173F30", fontWeight: 700 }}>
                      {selectedHistoryOrder.status}
                    </p>
                  </div>
                </div>

                <div className="order-details-info-row">
                  <div>
                    <span className="order-details-label">Customer Name</span>
                    <p className="order-details-value">{selectedHistoryOrder.customerName || "Customer"}</p>
                  </div>
                  <div>
                    <span className="order-details-label">Phone</span>
                    <p className="order-details-value">{selectedHistoryOrder.customerPhone || "N/A"}</p>
                  </div>
                </div>

                <div className="order-details-address-box">
                  <span className="order-details-label">Service Address</span>
                  <p className="order-details-value">{selectedHistoryOrder.customerAddress || "Home address"}</p>
                </div>

                <div className="order-details-items-section">
                  <span className="order-details-label">Services Booked</span>
                  <div className="order-details-items-table">
                    {selectedHistoryOrder.items?.map((item, idx) => (
                      <div className="order-details-item-line" key={idx}>
                        <span>
                          <strong>{item.name}</strong> × {item.quantity}
                        </span>
                        <span>₹{Number(item.subtotal || 0).toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                    <div className="order-details-total-line">
                      <span>Total Amount</span>
                      <span>₹{Number(selectedHistoryOrder.total || 0).toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>

                <div className="order-details-payment-note">
                  <Info size={16} style={{ flexShrink: 0, marginTop: "2px" }} />
                  <div>
                    <strong>Payment Information ({selectedHistoryOrder.bookingType}):</strong>
                    <p style={{ margin: "2px 0 0" }}>{selectedHistoryOrder.statusNote}</p>
                  </div>
                </div>
              </div>

              <div className="order-details-modal-footer">
                <button
                  type="button"
                  className="order-details-close-btn"
                  onClick={() => setSelectedHistoryOrder(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
