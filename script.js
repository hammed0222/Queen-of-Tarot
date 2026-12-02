// Queen of Tarot: Supabase bookings + authenticated admin dashboard.
(() => {
  "use strict";

  // Replace these with your Supabase Project URL and publishable key.
  // NEVER put a service_role/secret key in frontend JavaScript.
  const SUPABASE_URL ="https://yjpoplnnaywmthodbblm.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZLZtALrLogA1hclsgsBFfw_moZSPtRb";

  const configured = window.supabase &&
    SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") &&
    SUPABASE_PUBLISHABLE_KEY && !SUPABASE_PUBLISHABLE_KEY.includes("YOUR_");
  const db = configured
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;

  const form = document.getElementById("booking-form");
  const serviceSelect = document.getElementById("service");
  const cards = [...document.querySelectorAll(".service-card")];
  const status = document.getElementById("form-status");
  const submitButton = form.querySelector(".submit-button");
  const adminToggle = document.getElementById("admin-toggle");
  const adminPanel = document.getElementById("admin-panel");
  const loginArea = document.getElementById("admin-login-area");
  const dashboard = document.getElementById("admin-dashboard");
  const loginForm = document.getElementById("admin-login-form");
  const adminStatus = document.getElementById("admin-status");
  const searchInput = document.getElementById("booking-search");
  const tableBody = document.getElementById("booking-table-body");
  const emptyState = document.getElementById("empty-state");

  function adminMessage(message, type = "") {
    adminStatus.textContent = message;
    adminStatus.className = `admin-status ${type}`;
  }

  function selectService(name) {
    serviceSelect.value = name;
    cards.forEach(card => card.setAttribute("aria-pressed", String(card.dataset.service === name)));
  }
  cards.forEach(card => card.addEventListener("click", () => selectService(card.dataset.service)));
  serviceSelect.addEventListener("change", () => selectService(serviceSelect.value));

  function setError(name, message) {
    const field = document.getElementById(name);
    document.getElementById(`${name}-error`).textContent = message || "";
    field.classList.toggle("invalid", Boolean(message));
    field.setAttribute("aria-invalid", String(Boolean(message)));
  }

  function validate(values) {
    let valid = true;
    ["service", "firstName", "lastName", "email", "phone", "message"].forEach(name => {
      let error = "";
      if (!values[name].trim()) error = "This field is required.";
      if (name === "email" && values.email.trim() &&
          !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) {
        error = "Please enter a valid email address.";
      }
      setError(name, error);
      if (error) valid = false;
    });
    return valid;
  }

  function resetForm() {
    form.reset();
    cards.forEach(card => card.setAttribute("aria-pressed", "false"));
    ["service", "firstName", "lastName", "email", "phone", "message"].forEach(name => setError(name, ""));
  }

  // Public visitors can submit bookings. RLS allows INSERT only for anon users.
  form.addEventListener("submit", async event => {
    event.preventDefault();
    status.className = "form-status";
    status.textContent = "";

    const values = {
      service: serviceSelect.value,
      firstName: document.getElementById("firstName").value,
      lastName: document.getElementById("lastName").value,
      email: document.getElementById("email").value,
      phone: document.getElementById("phone").value,
      message: document.getElementById("message").value
    };

    if (!validate(values)) {
      status.textContent = "Please correct the highlighted fields and try again.";
      status.className = "form-status error";
      form.querySelector(".invalid")?.focus();
      return;
    }
    if (!db) {
      status.textContent = "The booking system is not configured yet. Please contact us by phone.";
      status.className = "form-status error";
      console.error("Set the Supabase URL and publishable key in script.js.");
      return;
    }

    const option = serviceSelect.options[serviceSelect.selectedIndex];
    const booking = {
      service: values.service,
      price: Number(option.dataset.price),
      first_name: values.firstName.trim(),
      last_name: values.lastName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      message: values.message.trim()
    };

    submitButton.disabled = true;
    submitButton.textContent = "SUBMITTING...";
    try {
      const { error } = await db.from("bookings").insert([booking]);
      if (error) throw error;

      status.textContent = `Thank you ${booking.first_name}, your session for ${booking.service} has been booked!`;
      status.className = "form-status success";
      resetForm();

      const { data: { session } } = await db.auth.getSession();
      if (session && !dashboard.hidden) await renderBookings();
    } catch (error) {
      console.error("Booking submission error:", error);
      status.textContent = "Your booking could not be submitted. Please check your connection and try again.";
      status.className = "form-status error";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "✦ BOOK MY SESSION ✦";
    }
  });

  // Admin login: database RLS checks app_metadata.role === "admin".
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!db) return adminMessage("Configure Supabase in script.js first.", "error");

    const email = document.getElementById("admin-email").value.trim();
    const password = document.getElementById("admin-password").value;
    const button = loginForm.querySelector("button[type='submit']");
    button.disabled = true;
    adminMessage("Signing in...");
    try {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await showDashboard();
    } catch (error) {
      console.error("Admin login error:", error);
      adminMessage("Sign-in failed. Check your credentials and admin role.", "error");
    } finally {
      button.disabled = false;
    }
  });

  async function showDashboard() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
      loginArea.hidden = false;
      dashboard.hidden = true;
      return;
    }
    loginArea.hidden = true;
    dashboard.hidden = false;
    await renderBookings();
  }

  document.getElementById("admin-logout").addEventListener("click", async () => {
    if (!db) return;
    await db.auth.signOut();
    dashboard.hidden = true;
    loginArea.hidden = false;
    loginForm.reset();
    adminMessage("You have signed out.", "success");
  });

  async function loadBookings() {
    const { data, error } = await db.from("bookings")
      .select("*").order("created_at", { ascending: false });
    if (error) {
      console.error("Read failed; check admin role and RLS policies:", error);
      adminMessage("Could not load records. Check the admin role and SQL policies.", "error");
      return null;
    }
    return data || [];
  }

  async function renderBookings() {
    const bookings = await loadBookings();
    if (bookings === null) {
      tableBody.replaceChildren();
      emptyState.hidden = false;
      emptyState.textContent = "Bookings could not be loaded.";
      return;
    }
    const term = searchInput.value.trim().toLowerCase();
    const filtered = bookings.filter(b =>
      [b.first_name, b.last_name, b.email, b.phone, b.service].join(" ").toLowerCase().includes(term)
    );
    tableBody.replaceChildren();
    emptyState.hidden = filtered.length > 0;
    emptyState.textContent = bookings.length ? "No matching bookings found." : "No bookings saved yet.";

    filtered.forEach(booking => {
      const row = document.createElement("tr");
      [
        `${booking.first_name || ""} ${booking.last_name || ""}`.trim(),
        booking.service || "—",
        `$${Number(booking.price || 0).toFixed(2)}`,
        `${booking.email || ""} ${booking.phone || ""}`.trim(),
        booking.created_at ? new Date(booking.created_at).toLocaleString() : "—"
      ].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      const action = document.createElement("td");
      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete-button";
      del.textContent = "Delete";
      del.addEventListener("click", async () => {
        if (!confirm("Delete this booking permanently?")) return;
        const { error } = await db.from("bookings").delete().eq("id", booking.id);
        if (error) {
          alert("Delete failed. Check administrator permissions.");
          console.error(error);
          return;
        }
        await renderBookings();
      });
      action.appendChild(del);
      row.appendChild(action);
      tableBody.appendChild(row);
    });
  }

  adminToggle.addEventListener("click", async () => {
    const opening = adminPanel.hidden;
    adminPanel.hidden = !opening;
    adminToggle.setAttribute("aria-expanded", String(opening));
    adminToggle.textContent = opening ? "Close Admin" : "Admin Login";
    if (!opening) return;
    if (!db) {
      loginArea.hidden = false;
      dashboard.hidden = true;
      return adminMessage("Configure Supabase in script.js first.", "error");
    }
    const { data: { session } } = await db.auth.getSession();
    if (session) await showDashboard();
    else {
      loginArea.hidden = false;
      dashboard.hidden = true;
    }
  });

  searchInput.addEventListener("input", renderBookings);

  document.getElementById("download-bookings").addEventListener("click", async () => {
    const bookings = await loadBookings();
    if (bookings === null) return;
    const blob = new Blob([JSON.stringify(bookings, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bookings.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });
})();
