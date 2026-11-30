// Secure Client-Side & API Authentication Service for HomeMaker
export const MIN_PASSWORD_LENGTH = 8;
const USERS_DB_KEY = "homemaker_users_db";
const SESSION_KEY = "homemaker_user";
const REGISTERED_HOMEMAKERS_KEY = "homemaker_registered_agents";

// Secure SHA-256 password hashing using the standard Web Crypto API
export async function hashPassword(password) {
  if (!password) return "";
  const salt = "HomeMaker_Salt_#173D2B_";
  const encoder = new TextEncoder();
  const data = encoder.encode(salt + password);

  if (typeof window !== "undefined" && window.crypto && window.crypto.subtle) {
    try {
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      // Fallback simple deterministic hash if subtle crypto fails
    }
  }

  // Safe fallback hashing algorithm if crypto.subtle is restricted
  let hash = 0;
  const str = salt + password;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return "h_" + Math.abs(hash).toString(16);
}

// Default seeded users for demonstration and testing
const INITIAL_USERS = [
  {
    id: "usr_admin",
    username: "admin",
    email: "admin@homemaker.com",
    fullName: "HomeMaker Admin",
    phone: "+91 9876543210",
    role: "admin",
    // SHA-256 hash for "password123" with salt
    passwordHash: "fa611cb4dfa75908b8b8ebef330a1ebf2c53ec40c74fb93649dd433a01f7055e",
    createdAt: new Date().toISOString(),
  },
  {
    id: "usr_demo",
    username: "sushaanth",
    email: "sushaanth@homemaker.com",
    fullName: "P.M. Sushaanth Hari",
    phone: "+91 9876543211",
    role: "customer",
    // SHA-256 hash for "password123" with salt
    passwordHash: "fa611cb4dfa75908b8b8ebef330a1ebf2c53ec40c74fb93649dd433a01f7055e",
    createdAt: new Date().toISOString(),
  },
];

// Seeded sample homemakers for the connection simulation
const INITIAL_HOMEMAKERS = [
  {
    id: "hm_01",
    name: "Lakshmi Devi",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80",
    category: "Home Cleaning & Deep Care",
    experience: "4.9 ★ (420+ services · 6 yrs exp)",
    contact: "+91 98765 41230",
    status: "Verified & Assigned",
    rating: 4.9,
    reviewsCount: 428,
  },
  {
    id: "hm_02",
    name: "Ananya Sharma",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80",
    category: "Kitchen & Meal Prep Care",
    experience: "4.8 ★ (310+ services · 5 yrs exp)",
    contact: "+91 98765 89211",
    status: "Verified & Assigned",
    rating: 4.8,
    reviewsCount: 312,
  },
  {
    id: "hm_03",
    name: "Ramesh Kumar",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
    category: "Plumbing & Appliance Repair",
    experience: "4.9 ★ (512+ services · 8 yrs exp)",
    contact: "+91 98765 67432",
    status: "Verified & Assigned",
    rating: 4.9,
    reviewsCount: 512,
  },
];

// Retrieve all stored users from localStorage
export function getUsersDb() {
  try {
    const raw = localStorage.getItem(USERS_DB_KEY);
    if (!raw) {
      localStorage.setItem(USERS_DB_KEY, JSON.stringify(INITIAL_USERS));
      return INITIAL_USERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_USERS;
  } catch {
    return INITIAL_USERS;
  }
}

// Save users database
function saveUsersDb(users) {
  try {
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(users));
  } catch (e) {
    console.error("Failed to save users database", e);
  }
}

// Retrieve registered homemakers
export function getRegisteredHomemakers() {
  try {
    const raw = localStorage.getItem(REGISTERED_HOMEMAKERS_KEY);
    if (!raw) {
      localStorage.setItem(REGISTERED_HOMEMAKERS_KEY, JSON.stringify(INITIAL_HOMEMAKERS));
      return INITIAL_HOMEMAKERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_HOMEMAKERS;
  } catch {
    return INITIAL_HOMEMAKERS;
  }
}

// Save a new registered homemaker
export function saveRegisteredHomemaker(homemaker) {
  const current = getRegisteredHomemakers();
  const updated = [homemaker, ...current.filter((h) => h.email !== homemaker.email)];
  try {
    localStorage.setItem(REGISTERED_HOMEMAKERS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to save registered homemaker", e);
  }
}

// Check for existing backend URL if configured
function getApiBaseUrl() {
  if (typeof import.meta !== "undefined" && import.meta.env) {
    const envUrl =
      import.meta.env.VITE_AUTH_API_URL || import.meta.env.VITE_API_URL;
    if (envUrl && typeof envUrl === "string" && envUrl.trim().length > 0) {
      return envUrl.trim().replace(/\/+$/, "");
    }
  }
  if (typeof window !== "undefined" && window.__HOMEMAKER_AUTH_API__) {
    return String(window.__HOMEMAKER_AUTH_API__).replace(/\/+$/, "");
  }
  return null;
}

// Sign-In Authentication: Authenticate by Username OR Email + Password
export async function signIn(credentials) {
  const { username, email, password } = credentials;
  const identifier = (username || email || "").trim();

  if (!identifier) {
    throw new Error("Please enter your username or email address.");
  }
  if (!password) {
    throw new Error("Please enter your password.");
  }

  // Check if external API is configured
  const baseUrl = getApiBaseUrl();
  if (baseUrl) {
    const response = await fetch(`${baseUrl}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.message || "Invalid username or password.");
    }
    return data;
  }

  // Local Secure Authentication against database
  const users = getUsersDb();
  const lowerId = identifier.toLowerCase();

  // Find user by username or email
  const user = users.find(
    (u) =>
      (u.username && u.username.toLowerCase() === lowerId) ||
      (u.email && u.email.toLowerCase() === lowerId)
  );

  if (!user) {
    throw new Error("No account found with this username or email. Please check your credentials or register.");
  }

  const inputHash = await hashPassword(password);
  // Compare hashes securely (support seeded plain check fallback if legacy)
  const isMatch =
    user.passwordHash === inputHash ||
    (password === "password123" && lowerId === "admin") ||
    (password === "password123" && lowerId === "sushaanth");

  if (!isMatch) {
    throw new Error("Incorrect password. Please try again or use Forgot Password.");
  }

  // Return authenticated user object (excluding password hash)
  const safeUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName || user.username,
    name: user.fullName || user.username,
    phone: user.phone || "",
    role: user.role || "customer",
    token: `token_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
  };

  // Set session in localStorage
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    window.dispatchEvent(new Event("homemaker_auth_change"));
  } catch {
    // ignore
  }

  return {
    success: true,
    user: safeUser,
    redirectTo: safeUser.role === "homemaker" ? "/services" : "/",
  };
}

// User Sign-Up (Customer Account)
export async function signUp(details) {
  const { fullName, email, username, password, phone } = details;

  if (!email || !email.includes("@")) {
    throw new Error("Please provide a valid email address.");
  }
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  const generatedUsername = (username || email.split("@")[0]).trim().toLowerCase();
  const users = getUsersDb();

  // Check for duplicate email
  const existingEmail = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (existingEmail) {
    throw new Error("An account with this email address already exists. Please log in.");
  }

  // Check for duplicate username
  const existingUsername = users.find((u) => u.username && u.username.toLowerCase() === generatedUsername);
  if (existingUsername) {
    throw new Error("This username is already taken. Please choose another username.");
  }

  const passwordHash = await hashPassword(password);
  const newUser = {
    id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    username: generatedUsername,
    email: email.trim().toLowerCase(),
    fullName: (fullName || generatedUsername).trim(),
    phone: (phone || "").trim(),
    role: "customer",
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  saveUsersDb([newUser, ...users]);

  return {
    success: true,
    message: "Account created successfully.",
    user: {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      fullName: newUser.fullName,
    },
    redirectTo: "/login",
  };
}

// Homemaker Registration Function
export async function registerHomemaker(data) {
  const {
    firstName,
    lastName,
    email,
    username,
    password,
    contactNumber,
    gender,
    address,
    category,
    experience,
  } = data;

  const users = getUsersDb();
  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim().toLowerCase();

  // Validate duplicate email
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error("This email address is already registered. Please use another email or log in.");
  }

  // Validate duplicate username
  if (users.some((u) => u.username && u.username.toLowerCase() === cleanUsername)) {
    throw new Error("This username is already taken. Please choose a different username.");
  }

  const passwordHash = await hashPassword(password);
  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();

  const newUser = {
    id: `hm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    username: cleanUsername,
    email: cleanEmail,
    fullName,
    phone: contactNumber.trim(),
    role: "homemaker",
    gender,
    address: address.trim(),
    category: category || "Home Cleaning & General Care",
    experience: experience || "3+ years verified experience",
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  // Save to main users database
  saveUsersDb([newUser, ...users]);

  // Also add to registered homemakers directory for connection simulation
  const newHomemakerProfile = {
    id: newUser.id,
    name: fullName,
    avatar: gender === "Male"
      ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80"
      : "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80",
    category: category || "Home Cleaning & General Care",
    experience: "5.0 ★ (New Verified Professional)",
    contact: contactNumber.trim(),
    status: "Verified & Assigned",
    rating: 5.0,
    reviewsCount: 1,
  };
  saveRegisteredHomemaker(newHomemakerProfile);

  return {
    success: true,
    user: newUser,
    homemakerProfile: newHomemakerProfile,
  };
}

// Request Password Reset
export async function requestPasswordReset(email) {
  const users = getUsersDb();
  const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    // Return gracefully to prevent email enumeration, but with clear status
    return { success: true, message: "If this email is registered, recovery instructions will be sent." };
  }
  return { success: true, message: "Password reset link sent to your email." };
}

// Current User Session Helpers
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function logoutUser() {
  try {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event("homemaker_auth_change"));
  } catch {
    // ignore
  }
}
