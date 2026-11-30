import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Wrench,
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Bug,
  Heart,
  Package,
  Search,
  X,
  Clock,
  Star,
  Plus,
  Minus,
  Check,
  ShoppingBag,
  ChevronRight,
  Info,
  CreditCard,
  ZapIcon,
  CheckCircle2,
  MapPin,
  Phone,
  User as UserIcon,
  Navigation,
} from "lucide-react";
import { categories, servicesData } from "../data/servicesData.js";
import { SiteFooter } from "./HomeSections.jsx";
import { Velaris } from "./velaris.jsx";
import "./ServicesPage.css";

const iconMap = {
  Sparkles,
  Wrench,
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Bug,
  Heart,
  Package,
};

function CategoryIcon({ name, size = 18 }) {
  const IconComponent = iconMap[name] || Sparkles;
  return <IconComponent size={size} />;
}

export default function ServicesPage() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState({});
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [failedImages, setFailedImages] = useState({});

  // Customer form inputs inside Cart Drawer
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [formError, setFormError] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [locStatus, setLocStatus] = useState("");

  // Order Confirmation State
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const handleGetCurrentLocation = () => {
    setLocStatus("");
    if (!navigator.geolocation) {
      setLocStatus("Geolocation not supported by browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 6000);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "en" }, signal: controller.signal }
          );
          clearTimeout(tid);
          const data = await res.json();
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
            const addr = parts.length >= 2 ? parts.join(", ") : data.display_name;
            setCustomerAddress(addr);
            setLocStatus("Address detected!");
          } else {
            setCustomerAddress(`Current Location (Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)})`);
            setLocStatus("Location added.");
          }
        } catch {
          setCustomerAddress(`Current Location (Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)})`);
          setLocStatus("Location added.");
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === 1) {
          setLocStatus("Location permission denied. Enter manually.");
        } else {
          setLocStatus("Could not fetch location. Enter manually.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  };

  const toggleServiceCard = (serviceId) => {
    setSelectedCard((previous) => (previous === serviceId ? null : serviceId));
  };

  const handleServiceCardKeyDown = (event, serviceId) => {
    if (
      event.target === event.currentTarget &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      toggleServiceCard(serviceId);
    }
  };

  // Pre-fill user details if logged in
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("homemaker_user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        if (parsed.name) setCustomerName(parsed.name);
      }
    } catch {
      // Ignore parse error
    }
  }, []);

  // Scroll to top on initial page mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Handle ESC key to close modal or drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedService(null);
        setIsCartDrawerOpen(false);
        setConfirmedOrder(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Filter services based on activeCategory and searchQuery
  const filteredServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return servicesData.filter((service) => {
      const matchesCategory =
        activeCategory === "all" || service.categoryId === activeCategory;

      if (!matchesCategory) return false;

      if (!query) return true;

      const nameMatch = service.name.toLowerCase().includes(query);
      const descMatch = service.shortDescription.toLowerCase().includes(query);
      const catMatch = service.categoryName.toLowerCase().includes(query);
      const incMatch = service.inclusions?.some((inc) =>
        inc.toLowerCase().includes(query)
      );

      return nameMatch || descMatch || catMatch || incMatch;
    });
  }, [activeCategory, searchQuery]);

  // Group filtered services by category for structured layout
  const groupedServices = useMemo(() => {
    const groups = [];

    categories.forEach((cat) => {
      const items = filteredServices.filter(
        (service) => service.categoryId === cat.id
      );
      if (items.length > 0) {
        groups.push({
          category: cat,
          services: items,
        });
      }
    });

    return groups;
  }, [filteredServices]);

  // Cart operations
  const handleAddToCart = (serviceId) => {
    setCart((prev) => ({
      ...prev,
      [serviceId]: (prev[serviceId] || 0) + 1,
    }));
  };

  const handleDecreaseQuantity = (serviceId) => {
    setCart((prev) => {
      const current = prev[serviceId] || 0;
      if (current <= 1) {
        const copy = { ...prev };
        delete copy[serviceId];
        return copy;
      }
      return {
        ...prev,
        [serviceId]: current - 1,
      };
    });
  };

  const handleClearCart = () => {
    setCart({});
    setFormError("");
    setIsCartDrawerOpen(false);
  };

  // Cart totals
  const totalItemsCount = useMemo(() => {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  }, [cart]);

  const totalCartPrice = useMemo(() => {
    return Object.entries(cart).reduce((sum, [serviceId, qty]) => {
      const service = servicesData.find((s) => s.id === serviceId);
      return sum + (service ? service.price * qty : 0);
    }, 0);
  }, [cart]);

  // Cart items list with service object
  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([serviceId, quantity]) => {
        const service = servicesData.find((s) => s.id === serviceId);
        return {
          service,
          name: service?.name || "Service",
          quantity,
          price: service?.price || 0,
          subtotal: service ? service.price * quantity : 0,
        };
      })
      .filter((item) => item.service != null);
  }, [cart]);

  // Save active cart to localStorage whenever it changes
  useEffect(() => {
    try {
      if (cartItems.length > 0) {
        localStorage.setItem(
          "homemaker_cart_state",
          JSON.stringify({
            items: cartItems.map((ci) => ({
              id: ci.service.id,
              name: ci.service.name,
              price: ci.service.price,
              quantity: ci.quantity,
              subtotal: ci.subtotal,
            })),
            total: totalCartPrice,
          })
        );
      }
    } catch {
      // ignore
    }
  }, [cartItems, totalCartPrice]);

  const handleImageError = (serviceId) => {
    setFailedImages((prev) => ({ ...prev, [serviceId]: true }));
  };

  // Handle Order Placement (Pay Online or Instant Booking)
  const handlePlaceOrder = (bookingType) => {
    if (cartItems.length === 0) {
      setFormError("Your cart is empty. Please add services before checkout.");
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setFormError("Please enter your name, contact phone, and service address.");
      return;
    }

    setFormError("");

    const orderId = `HM-${Math.floor(10000 + Math.random() * 90000)}`;
    const isPayOnline = bookingType === "Pay Online";

    let userEmail = null;
    try {
      const storedUser = localStorage.getItem("homemaker_user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        userEmail = parsed.email || null;
      }
    } catch {
      // Storage error fallback
    }

    const newOrder = {
      id: orderId,
      bookingType,
      status: isPayOnline ? "Payment Pending (Gateway Unconfigured)" : "Order Confirmed (Technician Pending)",
      createdAt: new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
      userEmail,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      items: cartItems.map((ci) => ({
        name: ci.service.name,
        quantity: ci.quantity,
        subtotal: ci.subtotal,
      })),
      total: totalCartPrice,
      statusNote: isPayOnline
        ? "Payment gateway is currently not configured / in developer test mode. No payment was charged. Our booking coordinator will confirm your appointment."
        : "Instant booking demonstration confirmed. Our local field manager will reach out shortly to assign technician arrival time.",
    };

    // Save order in master tracking list
    try {
      const stored = localStorage.getItem("homemaker_orders");
      const existing = stored ? JSON.parse(stored) : [];
      const filtered = existing.filter((o) => o.id !== newOrder.id);
      localStorage.setItem("homemaker_orders", JSON.stringify([newOrder, ...filtered]));
    } catch {
      // Storage error fallback
    }

    // Save order in user-specific history key
    if (userEmail) {
      try {
        const userKey = `homemaker_orders_${userEmail.toLowerCase().trim()}`;
        const userStored = localStorage.getItem(userKey);
        const userExisting = userStored ? JSON.parse(userStored) : [];
        const userFiltered = userExisting.filter((o) => o.id !== newOrder.id);
        localStorage.setItem(userKey, JSON.stringify([newOrder, ...userFiltered]));
      } catch {
        // Storage error fallback
      }
    }

    // Set confirmed order for modal display
    setConfirmedOrder(newOrder);

    // Reset cart and close drawer
    setCart({});
    setIsCartDrawerOpen(false);
  };

  return (
    <div className="services-page">
      {/* 1. Header Section with Velaris WebGL background */}
      <header className="services-header">
        <Velaris
          className="services-hero-bg"
          backgroundColor="#F7F7F2"
          primaryGradient="#E8EFE8"
          secondaryGradient="#DCE8DE"
          thirdGradient="#F0EBDD"
          fourthGradient="#E5EAE2"
          opacity={0.16}
        />
        <div className="services-header-inner">
          <h1 className="services-title">Explore Our Home Services</h1>
          <p className="services-subtitle">
            Thoughtful care and dependable services for every home.
          </p>

          {/* Search Bar */}
          <div className="services-search-form">
            <div className="services-search-input-wrap">
              <Search className="services-search-icon" size={20} />
              <input
                className="services-search-input"
                type="text"
                placeholder="Search for services (e.g. kitchen cleaning, AC repair, plumbing...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search home services"
              />
              {searchQuery && (
                <button
                  className="services-search-clear"
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            {searchQuery && (
              <p className="services-search-meta">
                Found {filteredServices.length} service{filteredServices.length === 1 ? "" : "s"} matching &ldquo;{searchQuery}&rdquo;
              </p>
            )}
          </div>
        </div>
      </header>

      {/* 2. Category Navigation Tabs */}
      <section className="services-categories-section" aria-label="Service categories navigation">
        <div className="services-categories-inner">
          <div className="services-categories-header">
            <h2>Service Categories</h2>
            <span className="services-categories-count">{categories.length} Categories Available</span>
          </div>

          <div className="services-categories-scroll">
            <button
              type="button"
              className={`services-cat-btn ${activeCategory === "all" ? "services-cat-btn-active" : ""}`}
              onClick={() => setActiveCategory("all")}
            >
              <span>All Services</span>
              <span className="services-cat-badge">{servicesData.length}</span>
            </button>

            {categories.map((cat) => {
              const count = servicesData.filter((s) => s.categoryId === cat.id).length;
              const isActive = activeCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`services-cat-btn ${isActive ? "services-cat-btn-active" : ""}`}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  <CategoryIcon name={cat.icon} size={16} />
                  <span>{cat.name}</span>
                  <span className="services-cat-badge">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Main Services Listing */}
      <main className="services-main-content">
        {groupedServices.length === 0 ? (
          <div className="services-empty">
            <Info className="services-empty-icon" size={44} />
            <h3>No services found</h3>
            <p>
              We couldn&apos;t find any service matching &ldquo;{searchQuery}&rdquo; in this category.
            </p>
            <button
              className="services-reset-btn"
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("all");
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          groupedServices.map(({ category, services }) => (
            <section
              key={category.id}
              className="services-group"
              id={`cat-${category.id}`}
              aria-labelledby={`heading-${category.id}`}
            >
              <div className="services-group-header">
                <div>
                  <h2 className="services-group-title" id={`heading-${category.id}`}>
                    <span className="services-group-icon">
                      <CategoryIcon name={category.icon} size={20} />
                    </span>
                    {category.name}
                  </h2>
                  <p className="services-group-tagline">{category.tagline}</p>
                </div>
                <span className="services-cat-badge">{services.length} options</span>
              </div>

              {/* Service Cards Grid */}
              <div className="services-grid">
                {services.map((service) => {
                  const qty = cart[service.id] || 0;
                  const isImageFailed = failedImages[service.id];

                  return (
                    <article
                      className={`service-card${selectedCard === service.id ? " service-card-selected" : ""}`}
                      key={service.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selectedCard === service.id}
                      onClick={() => toggleServiceCard(service.id)}
                      onKeyDown={(event) => handleServiceCardKeyDown(event, service.id)}
                    >
                      {/* Left: Service Information */}
                      <div className="service-card-info">
                        <h3 className="service-card-name">{service.name}</h3>

                        <div className="service-card-meta">
                          <span className="service-card-rating">
                            <Star size={13} />
                            {service.rating} ({service.reviewsCount})
                          </span>
                          <span className="service-card-duration">
                            <Clock size={13} />
                            {service.duration}
                          </span>
                        </div>

                        <div className="service-card-price">
                          <span>Starts at</span>
                          ₹{service.price.toLocaleString("en-IN")}
                        </div>

                        <p className="service-card-desc">{service.shortDescription}</p>

                        <button
                          type="button"
                          className="service-card-details-btn"
                          onClick={() => setSelectedService(service)}
                        >
                          View Details &rarr;
                        </button>
                      </div>

                      {/* Right: Service Image & Add Button */}
                      <div className="service-card-visual">
                        <div className="service-card-image-wrap">
                          {!isImageFailed ? (
                            <img
                              className="service-card-image"
                              src={service.image}
                              alt={service.name}
                              loading="lazy"
                              onError={() => handleImageError(service.id)}
                            />
                          ) : (
                            <div className="service-image-fallback">
                              <CategoryIcon name={category.icon} size={28} />
                              <span>{service.name.split(" ")[0]}</span>
                            </div>
                          )}
                        </div>

                        <div className="service-card-actions">
                          {qty === 0 ? (
                            <button
                              type="button"
                              className="service-add-btn"
                              onClick={() => handleAddToCart(service.id)}
                              aria-label={`Add ${service.name}`}
                            >
                              <Plus size={15} />
                              Add
                            </button>
                          ) : (
                            <div className="service-qty-control" aria-label={`Quantity controls for ${service.name}`}>
                              <button
                                type="button"
                                className="service-qty-btn"
                                onClick={() => handleDecreaseQuantity(service.id)}
                                aria-label="Decrease quantity"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="service-qty-count">{qty}</span>
                              <button
                                type="button"
                                className="service-qty-btn"
                                onClick={() => handleAddToCart(service.id)}
                                aria-label="Increase quantity"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>

      {/* 4. Service Details Modal */}
      {selectedService && (
        <div
          className="service-modal-overlay"
          onClick={() => setSelectedService(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-service-title"
        >
          <div
            className="service-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="service-modal-header">
              <img
                className="service-modal-img"
                src={selectedService.image}
                alt={selectedService.name}
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
              <span className="service-modal-badge">
                {selectedService.categoryName}
              </span>
              <button
                type="button"
                className="service-modal-close"
                onClick={() => setSelectedService(null)}
                aria-label="Close service details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="service-modal-body">
              <h2 className="service-modal-title" id="modal-service-title">
                {selectedService.name}
              </h2>

              <div className="service-modal-price-bar">
                <div className="service-modal-price">
                  ₹{selectedService.price.toLocaleString("en-IN")}
                </div>
                <div className="service-modal-duration">
                  <Clock size={14} />
                  <span>Estimated Time: {selectedService.duration}</span>
                </div>
              </div>

              <p className="service-modal-full-desc">
                {selectedService.fullDescription}
              </p>

              <h4 className="service-modal-section-title">What&apos;s Included</h4>
              <ul className="service-modal-inclusions">
                {selectedService.inclusions.map((item, index) => (
                  <li key={index}>
                    <Check className="service-modal-check" size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {selectedService.exclusions && selectedService.exclusions.length > 0 && (
                <div className="service-modal-exclusions">
                  <p>
                    <strong>Please note:</strong> {selectedService.exclusions.join(", ")}.
                  </p>
                </div>
              )}
            </div>

            <div className="service-modal-footer">
              <div className="service-modal-footer-price">
                ₹{selectedService.price.toLocaleString("en-IN")}
                <span>Starting price</span>
              </div>

              <div className="service-modal-add-wrap">
                {(cart[selectedService.id] || 0) === 0 ? (
                  <button
                    type="button"
                    className="service-add-btn"
                    onClick={() => handleAddToCart(selectedService.id)}
                  >
                    <Plus size={15} />
                    Add Service
                  </button>
                ) : (
                  <div className="service-qty-control">
                    <button
                      type="button"
                      className="service-qty-btn"
                      onClick={() => handleDecreaseQuantity(selectedService.id)}
                    >
                      <Minus size={14} />
                    </button>
                    <span className="service-qty-count">
                      {cart[selectedService.id]}
                    </span>
                    <button
                      type="button"
                      className="service-qty-btn"
                      onClick={() => handleAddToCart(selectedService.id)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Sticky Bottom Floating Cart Bar */}
      {totalItemsCount > 0 && (
        <aside className="cart-floating-bar" aria-label="Cart summary">
          <div className="cart-bar-info">
            <div className="cart-bar-icon-wrap">
              <ShoppingBag size={20} />
            </div>
            <div>
              <p className="cart-bar-count">
                {totalItemsCount} service{totalItemsCount === 1 ? "" : "s"} selected
              </p>
              <p className="cart-bar-total">
                Total: <span>₹{totalCartPrice.toLocaleString("en-IN")}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            className="cart-bar-btn"
            onClick={() => setIsCartDrawerOpen(true)}
          >
            <span>View Summary</span>
            <ChevronRight size={16} />
          </button>
        </aside>
      )}

      {/* 6. Expandable Cart Summary Drawer */}
      {isCartDrawerOpen && (
        <div
          className="cart-drawer-overlay"
          onClick={() => setIsCartDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart Summary"
        >
          <div
            className="cart-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cart-drawer-header">
              <h3>
                <ShoppingBag size={20} />
                Selected Services ({totalItemsCount})
              </h3>
              <button
                type="button"
                className="cart-drawer-close"
                onClick={() => setIsCartDrawerOpen(false)}
                aria-label="Close cart drawer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="cart-drawer-items">
              {cartItems.map(({ service, quantity, subtotal }) => (
                <div className="cart-drawer-item" key={service.id}>
                  <div className="cart-drawer-item-info">
                    <h4 className="cart-drawer-item-name">{service.name}</h4>
                    <p className="cart-drawer-item-cat">{service.categoryName}</p>
                    <p className="cart-drawer-item-subtotal">
                      ₹{subtotal.toLocaleString("en-IN")} (₹{service.price} × {quantity})
                    </p>
                  </div>

                  <div className="cart-drawer-item-qty">
                    <div className="service-qty-control">
                      <button
                        type="button"
                        className="service-qty-btn"
                        onClick={() => handleDecreaseQuantity(service.id)}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="service-qty-count">{quantity}</span>
                      <button
                        type="button"
                        className="service-qty-btn"
                        onClick={() => handleAddToCart(service.id)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Customer Details Form */}
            <div className="cart-drawer-form-section">
              <div className="cart-drawer-address-header">
                <h4 className="cart-drawer-form-title">Service Address &amp; Contact</h4>
                <button
                  type="button"
                  className="cart-use-location-btn"
                  onClick={handleGetCurrentLocation}
                  disabled={isLocating}
                >
                  <Navigation size={13} />
                  <span>{isLocating ? "Locating..." : "Use My Current Location"}</span>
                </button>
              </div>
              {locStatus && <p className="cart-location-status-badge">{locStatus}</p>}

              <div className="cart-drawer-input-group">
                <input
                  type="text"
                  className="cart-drawer-input"
                  placeholder="Your Full Name *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <input
                  type="tel"
                  className="cart-drawer-input"
                  placeholder="Phone Number (e.g. 9876543210) *"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
                <textarea
                  className="cart-drawer-input cart-drawer-textarea"
                  placeholder="Full Home Address (House No, Street, City) *"
                  rows={2}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                />
              </div>
              {formError && <p className="cart-drawer-error">{formError}</p>}
            </div>

            {/* Drawer Footer with Pay Online & Instant Booking directly above Clear Cart */}
            <div className="cart-drawer-footer">
              <div className="cart-drawer-bill">
                <span className="cart-drawer-bill-label">Estimated Total</span>
                <span className="cart-drawer-bill-total">
                  ₹{totalCartPrice.toLocaleString("en-IN")}
                </span>
              </div>

              {/* Action buttons directly ABOVE Clear Cart */}
              <div className="cart-drawer-actions">
                <button
                  type="button"
                  className="cart-action-btn-pay"
                  onClick={() => handlePlaceOrder("Pay Online")}
                >
                  <CreditCard size={18} />
                  Pay Online
                </button>
                <button
                  type="button"
                  className="cart-action-btn-instant"
                  onClick={() => handlePlaceOrder("Instant Booking")}
                >
                  <ZapIcon size={18} />
                  Instant Booking
                </button>
              </div>

              <button
                type="button"
                className="cart-drawer-clear-btn"
                onClick={handleClearCart}
              >
                Clear Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Order Confirmation Modal */}
      {confirmedOrder && (
        <div
          className="order-modal-overlay"
          onClick={() => setConfirmedOrder(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="order-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="order-modal-icon-wrap">
              <CheckCircle2 size={36} />
            </div>

            {/* Exact required heading */}
            <h2 className="order-modal-title">Your order has been confirmed!</h2>
            <p className="order-modal-subtitle">
              Thank you for trusting HomeMaker. Your booking request has been successfully recorded.
            </p>

            <div className="order-modal-id-box">
              <span className="order-modal-id-label">Order ID</span>
              <span className="order-modal-id-val">{confirmedOrder.id}</span>
            </div>

            <div className="order-modal-details">
              <div className="order-modal-details-row">
                <span>Booking Method:</span>
                <strong>{confirmedOrder.bookingType}</strong>
              </div>
              <div className="order-modal-details-row">
                <span>Customer Name:</span>
                <strong>{confirmedOrder.customerName}</strong>
              </div>
              <div className="order-modal-details-row">
                <span>Phone:</span>
                <span>{confirmedOrder.customerPhone}</span>
              </div>
              <div className="order-modal-details-row">
                <span>Service Address:</span>
                <span>{confirmedOrder.customerAddress}</span>
              </div>

              {/* Items List */}
              <div className="order-modal-items-list">
                {confirmedOrder.items.map((item, idx) => (
                  <div className="order-modal-item-entry" key={idx}>
                    <span>{item.quantity}× {item.name}</span>
                    <strong>₹{item.subtotal.toLocaleString("en-IN")}</strong>
                  </div>
                ))}
              </div>

              <div className="order-modal-details-row">
                <span>Grand Total:</span>
                <strong style={{ fontSize: "1.1rem", color: "#103B2B" }}>
                  ₹{confirmedOrder.total.toLocaleString("en-IN")}
                </strong>
              </div>

              {/* Homemaker Agent Connection Section */}
              <div className="order-modal-hm-card">
                <div className="order-modal-hm-badge">
                  <span className="pulse-dot" />
                  <span>Homemaker Connected &amp; Assigned</span>
                </div>
                <div className="order-modal-hm-profile">
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80"
                    alt="Lakshmi Devi"
                    className="order-modal-hm-avatar"
                  />
                  <div className="order-modal-hm-meta">
                    <h4 className="order-modal-hm-name">Lakshmi Devi</h4>
                    <p className="order-modal-hm-cat">Verified Home Service Professional</p>
                    <p className="order-modal-hm-exp">4.9 ★ Rating · 420+ services · 6 yrs exp</p>
                  </div>
                </div>
                <p className="order-modal-hm-confirm">
                  <CheckCircle2 size={15} />
                  <span>Homemaker <strong>Lakshmi Devi</strong> has been assigned to your order.</span>
                </p>
              </div>
            </div>

            <div className="order-modal-notice">
              <Info size={15} style={{ display: "inline", marginRight: "6px", verticalAlign: "text-bottom" }} />
              <strong>Status Note: </strong>
              {confirmedOrder.statusNote}
            </div>

            <div className="order-modal-actions">
              <button
                type="button"
                className="order-modal-btn-track"
                onClick={() => {
                  const targetId = confirmedOrder.id;
                  setConfirmedOrder(null);
                  navigate(`/booking-summary?orderId=${targetId}`);
                }}
              >
                View Booking Summary &amp; Agent
              </button>
              <button
                type="button"
                className="order-modal-btn-track"
                onClick={() => {
                  const targetId = confirmedOrder.id;
                  setConfirmedOrder(null);
                  navigate(`/track-order?id=${targetId}`);
                }}
              >
                Track This Order
              </button>
              <button
                type="button"
                className="order-modal-btn-close"
                onClick={() => setConfirmedOrder(null)}
              >
                Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Bottom "Track Your Order" Section */}
      <section className="services-track-banner" aria-label="Track your order banner">
        <div className="services-track-banner-inner">
          <h2 className="services-track-banner-title">Track Your Order</h2>
          <p className="services-track-banner-desc">
            Your home service is just a step away. Track your order to stay updated on its progress.
          </p>
          <button
            type="button"
            className="services-track-banner-btn"
            onClick={() => navigate("/track-order")}
          >
            Track My Order
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter />
    </div>
  );
}
