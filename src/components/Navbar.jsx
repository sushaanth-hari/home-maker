import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, User, LogOut, Package, Search } from "lucide-react";
import hmLogo from "../assets/hm-logo.png";

const links = [
  { label: "Home", target: "home", isHome: true },
  { label: "About Us", target: "about" },
  { label: "Services", to: "/services", isPage: true },
  { label: "Track Order", to: "/track-order", isPage: true },
];

function Navbar() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const isHomePage = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const profileContainerRef = useRef(null);

  // Read current user reactively from localStorage
  useEffect(() => {
    const readUser = () => {
      try {
        const stored = window.localStorage.getItem("homemaker_user");
        if (stored) {
          setCurrentUser(JSON.parse(stored));
        } else {
          setCurrentUser(null);
        }
      } catch {
        setCurrentUser(null);
      }
    };

    readUser();
    window.addEventListener("storage", readUser);
    window.addEventListener("homemaker_auth_change", readUser);

    return () => {
      window.removeEventListener("storage", readUser);
      window.removeEventListener("homemaker_auth_change", readUser);
    };
  }, [pathname]);

  // Click outside and Escape key to close profile dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target)
      ) {
        setShowProfileMenu(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showProfileMenu]);

  // Compute active link based on current location and hash
  const activeLink = (() => {
    if (pathname === "/login") return "";
    if (pathname === "/services") return "Services";
    if (pathname === "/track-order") return "Track Order";
    if (!isHomePage) return "";
    if (!hash || hash === "#home") return "Home";
    const currentTarget = hash.slice(1);
    const match = links.find((l) => l.target === currentTarget);
    return match ? match.label : "Home";
  })();

  const getHref = (linkItem) => {
    if (linkItem.isHome) return "/";
    if (linkItem.isPage) return linkItem.to;
    return isHomePage ? `#${linkItem.target}` : `/#${linkItem.target}`;
  };

  const handleLinkClick = (isHome) => {
    setMenuOpen(false);
    setShowProfileMenu(false);
    if (isHome && isHomePage) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleLogout = () => {
    try {
      window.localStorage.removeItem("homemaker_user");
      window.dispatchEvent(new Event("homemaker_auth_change"));
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setShowProfileMenu(false);
    navigate("/");
  };

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <Link
          className="brand"
          to="/"
          aria-label="HomeMaker home"
          onClick={() => handleLinkClick(true)}
        >
          <img className="brand-logo" src={hmLogo} alt="HomeMaker" />
          <span className="brand-name">
            <span>Home</span>
            <span className="brand-maker">Maker</span>
          </span>
        </Link>

        <div
          className={`nav-links${menuOpen ? " nav-links-open" : ""}`}
          id="primary-navigation"
        >
          {links.map((linkItem) => {
            const { label, isHome } = linkItem;
            const active = activeLink === label;

            return (
              <Link
                className={`nav-link${active ? " nav-link-active" : ""}`}
                to={getHref(linkItem)}
                key={label}
                aria-current={active ? "page" : undefined}
                onClick={() => handleLinkClick(isHome)}
              >
                {label}
              </Link>
            );
          })}
          {/* Mobile-friendly access to Join as Homemaker inside menu */}
          <Link
            className="nav-link nav-link-mobile-join"
            to="/join-homemaker"
            onClick={() => handleLinkClick(false)}
          >
            Join as Homemaker
          </Link>
        </div>

        <div className="nav-user-actions">
          {/* Join as Homemaker Button */}
          <Link
            className="nav-join-homemaker"
            to="/join-homemaker"
            onClick={() => {
              setMenuOpen(false);
              setShowProfileMenu(false);
            }}
          >
            Join as Homemaker
          </Link>

          {/* 1. Login button */}
          <NavLink
            className="nav-login"
            to="/login"
            replace={pathname === "/login"}
            onClick={() => {
              setMenuOpen(false);
              setShowProfileMenu(false);
            }}
          >
            Login
          </NavLink>

          {/* 2. Profile Icon immediately AFTER Login */}
          <div className="nav-profile-container" ref={profileContainerRef}>
            <button
              className={`nav-profile-btn ${showProfileMenu ? "nav-profile-btn-active" : ""}`}
              type="button"
              onClick={() => setShowProfileMenu((prev) => !prev)}
              aria-label="User Profile"
              aria-expanded={showProfileMenu}
              title="User Profile"
            >
              <User size={18} strokeWidth={2} />
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="nav-profile-dropdown" role="dialog" aria-label="Profile Menu">
                {!currentUser ? (
                  /* A. When user is NOT logged in */
                  <div className="nav-profile-logged-out">
                    <div className="nav-profile-avatar-circle">
                      <User size={24} strokeWidth={2} />
                    </div>
                    <h4 className="nav-profile-title">Welcome to HomeMaker</h4>
                    <p className="nav-profile-subtext">
                      You are not logged in. Login to continue to your profile.
                    </p>
                    <button
                      className="nav-profile-login-btn"
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        setMenuOpen(false);
                        navigate("/login");
                      }}
                    >
                      Login to Continue
                    </button>
                  </div>
                ) : (
                  /* B. When user IS logged in */
                  <div className="nav-profile-logged-in">
                    <h4 className="nav-profile-title">My Profile</h4>
                    <div className="nav-profile-details">
                      <div className="nav-profile-avatar-circle">
                        <User size={22} strokeWidth={2} />
                      </div>
                      <div className="nav-profile-meta">
                        <p className="nav-profile-name">
                          {currentUser.name || currentUser.fullName || currentUser.email.split("@")[0]}
                        </p>
                        <p className="nav-profile-email">{currentUser.email}</p>
                        {currentUser.phone && (
                          <p className="nav-profile-phone">{currentUser.phone}</p>
                        )}
                      </div>
                    </div>

                    <div className="nav-profile-menu-links">
                      <button
                        type="button"
                        className="nav-profile-menu-item"
                        onClick={() => {
                          setShowProfileMenu(false);
                          setMenuOpen(false);
                          navigate("/track-order#my-orders");
                        }}
                      >
                        <Package size={16} />
                        <span>My Orders</span>
                      </button>

                      <button
                        type="button"
                        className="nav-profile-menu-item"
                        onClick={() => {
                          setShowProfileMenu(false);
                          setMenuOpen(false);
                          navigate("/track-order");
                        }}
                      >
                        <Search size={16} />
                        <span>Track Order</span>
                      </button>

                      <button
                        type="button"
                        className="nav-profile-menu-item nav-profile-logout"
                        onClick={handleLogout}
                      >
                        <LogOut size={16} />
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={23} strokeWidth={1.8} /> : <Menu size={23} strokeWidth={1.8} />}
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
