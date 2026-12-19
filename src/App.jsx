import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
export default function App() {
const [page, setPage] = useState("home");
const [slideIndex, setSlideIndex] = useState(0);
const [resetEmail, setResetEmail] = useState("");
const [resetPassword, setResetPassword] = useState("");
const [showResetPassword, setShowResetPassword] = useState(false);
const [verificationCode, setVerificationCode] = useState("");
const [enteredCode, setEnteredCode] = useState("");
const [menuOpen, setMenuOpen] = useState(false);
  
  const classTimes = {
  "Pole Fitness": "6:00 PM",
  "Spinny Pole": "6:00 PM",
  "Intro to Pole": "6:00 PM",
  "Aerial Hoop": "6:00 PM",
  "Aerial Silks": "6:00 PM",
  "Aerial Hammock": "6:00 PM"
};
  
const getClassTime = (className) =>
  classTimes[className] || "6:00 PM";
  
useEffect(() => {
  const params = new URLSearchParams(window.location.search);

// Direct links: legacypolestudio.com/classes, /pricing, /gallery, /contact.
// The matching rewrites live in vercel.json, which serves the app for these
// paths so this code actually gets a chance to run.
const pathPages = {
  classes: "classes",
  pricing: "pricing",
  gallery: "gallery",
  contact: "contact",
  login: "login"
};

const pathKey = window.location.pathname
  .replace(/^\/+|\/+$/g, "")
  .toLowerCase();

if (pathPages[pathKey]) {
  setPage(pathPages[pathKey]);
}

if (params.get("dashboard") === "true") {
  setPage("chooseClass");

  window.history.replaceState(
    {},
    document.title,
    window.location.pathname
  );
}

// Signup was interrupted (closed tab, went to email). Put them back on
// the code screen with their email intact instead of the login page.
restorePendingVerification();

// Same idea for the scheduling pages: if a student closed the tab or
// reloaded, return them to the calendar they were on.
restoreBookingPage();

  const interval = setInterval(() => {    setSlideIndex((prev) => (prev + 1) % 3);
  }, 4000);

  return () => clearInterval(interval);
}, []);

useEffect(() => {
  loadSpecialClasses();
  loadBookings();
  loadStudentBookings();
  loadStudentWaitlist();
  loadAdminWaitlist();
  loadTotalStudents();
  loadPracticeBookings();
  loadStudentPractice();
  loadPrivateBookings();
  loadStudentPrivate();

async function handlePaymentReturn() {
  const params = new URLSearchParams(window.location.search);

  if (params.get("paid") !== "true") return;

  const studentData = JSON.parse(
    localStorage.getItem("legacyStudent")
  );

  if (!studentData?.email) return;

  // What did they buy? buyPackage saves this just before checkout.
  const savedPkg = JSON.parse(
    localStorage.getItem("legacySelectedPackage") || "{}"
  );

  // Record the purchase day for the scheduling calendars, so a real
  // PayMongo buyer doesn't land on a greyed-out calendar with no window.
  if (savedPkg.name === "Self Studio Practice") {
    localStorage.setItem(
      `legacyPracticeStart_${studentData.email}`,
      toISODate(new Date())
    );
  } else if (savedPkg.name === "Private Class") {
    localStorage.setItem(
      `legacyPrivateStart_${studentData.email}`,
      toISODate(new Date())
    );
  }

  localStorage.removeItem("legacySelectedPackage");

  const goesToCalendar =
    savedPkg.name === "Self Studio Practice" ||
    savedPkg.name === "Private Class";

  // Route at once. Sitting on a blank page until the webhook lands is what
  // made the return feel slow.
  if (goesToCalendar) {
    setPaymentPending(true);
    setPaymentUnconfirmed(false);
  }

  window.history.replaceState({}, document.title, window.location.pathname);

  if (savedPkg.name === "Self Studio Practice") {
    setPage("practice");
  } else if (savedPkg.name === "Private Class") {
    setPage("privateClass");
  } else {
    setPage("chooseClass");
  }

  // Fetch the package once, and return true when it is there.
  const readPackage = async () => {
    const { data, error } = await supabase
      .from("students")
      .select("credits, package_expiry, package_type")
      .eq("email", studentData.email)
      .single();

    if (error) {
      console.log("Could not refresh student credits:", error);
      return false;
    }

    if (!data?.package_expiry) return false;

    await syncPackageOnRead(studentData.email, data);
    return true;
  };

  // Patient background poll: keep checking with a gentle backoff instead of
  // giving up at a fixed twelve seconds. A slow webhook still gets picked up.
  const waitForPackage = async () => {
    const delays = [1000, 2000, 3000, 5000, 5000, 5000, 5000, 5000, 5000];

    if (await readPackage()) return true;

    for (const delay of delays) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (await readPackage()) return true;
    }

    return false;
  };

  // Exposed so the retry link on the calendar can call it again.
  retryPackageRef.current = async () => {
    setPaymentUnconfirmed(false);
    setPaymentPending(true);

    const found = await readPackage();

    setPaymentPending(false);
    if (!found) setPaymentUnconfirmed(true);
  };

  (async () => {
    const found = await waitForPackage();

    setPaymentPending(false);

    if (!found) {
      console.log(
        "Package still not present after waiting — the webhook may be delayed."
      );
      if (goesToCalendar) setPaymentUnconfirmed(true);
      return;
    }

    if (!goesToCalendar) {
      alert("Payment received. Your dashboard has been refreshed.");
    } else {
      alert(
        savedPkg.name === "Self Studio Practice"
          ? "1 hr added for Studio Self Practice. Please choose date and time."
          : "Private Class confirmed. Please select date and time."
      );
    }
  })();
}

handlePaymentReturn();
  const channel = supabase
    .channel("Bookings-realtime")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "Bookings"
      },
      () => {
        loadBookings();
        loadStudentBookings();
        loadStudentWaitlist();
        loadAdminWaitlist();
        loadTotalStudents();
        loadPracticeBookings();
        loadStudentPractice();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);
  const [waiverAgreed, setWaiverAgreed] = useState(false);
const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
const [isLoggedIn, setIsLoggedIn] = useState(
  !!localStorage.getItem("legacyStudent")
);
  useEffect(() => {

  if (window.location.hash === "#legacy-admin") {
    localStorage.setItem("legacyAdminDevice", "true");
    localStorage.setItem("legacyAdmin", "true");
    setShowAdminLogin(true);
    setPage("adminDashboard");
  }

}, []);

useEffect(() => {
  const ONE_MONTH = 30 * 24 * 60 * 60 * 1000;

  const isLoggedIn = () =>
    !!(localStorage.getItem("legacyStudent") || localStorage.getItem("legacyAdmin"));

  const stamp = () => {
    if (isLoggedIn()) {
      localStorage.setItem("legacyLastActive", String(Date.now()));
    }
  };

  const logoutIfIdle = () => {
    if (!isLoggedIn()) return;
    const last = Number(localStorage.getItem("legacyLastActive") || 0);
    if (last && Date.now() - last > ONE_MONTH) {
      localStorage.removeItem("legacyStudent");
      localStorage.removeItem("legacyAdmin");
      localStorage.removeItem("legacyLastActive");
      alert("Session expired after 30 days of inactivity.");
      window.location.href = window.location.pathname;
    }
  };

  if (isLoggedIn() && !localStorage.getItem("legacyLastActive")) {
    localStorage.setItem("legacyLastActive", String(Date.now()));
  }

  logoutIfIdle();

  const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
  events.forEach((e) => window.addEventListener(e, stamp, { passive: true }));
  document.addEventListener("visibilitychange", logoutIfIdle);
  const interval = setInterval(logoutIfIdle, 60000);

  return () => {
    events.forEach((e) => window.removeEventListener(e, stamp));
    document.removeEventListener("visibilitychange", logoutIfIdle);
    clearInterval(interval);
  };
}, []);


  const [selectedDate, setSelectedDate] = useState(null);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);
  const [bookedSlots, setBookedSlots] = useState({});
  const [studentBookings, setStudentBookings] = useState([]);
  const [adminBookings, setAdminBookings] = useState([]);
  const [studentWaitlist, setStudentWaitlist] = useState([]);
const [adminWaitlist, setAdminWaitlist] = useState([]);

  const [studentRefreshing, setStudentRefreshing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
const [totalStudents, setTotalStudents] = useState(0);
const [packageExpiry, setPackageExpiry] = useState(null);
const [packageType, setPackageType] = useState(null);
// True between returning from PayMongo and the webhook landing the pass.
// While it is set, the scheduling pages hold their slot buttons so a fast
// tapper cannot hit the eligibility guard before the package exists.
const [paymentPending, setPaymentPending] = useState(false);
// Set when the wait runs out with no package — offers a manual retry
// instead of leaving the student on a dead calendar.
const [paymentUnconfirmed, setPaymentUnconfirmed] = useState(false);
// Holds the latest "check again" routine, so the retry link on a calendar
// page can re-run the package read without re-rendering the whole return.
const retryPackageRef = useRef(null);
const [lastBookedClass, setLastBookedClass] = useState("");
const [credits, setCredits] = useState(0);
// ── Studio Practice ────────────────────────────────────────────────────
// Its own table (practice_bookings), its own calendar, 4-5 PM + 5-6 PM,
// 5 students per hour, Monday-Saturday.
const PRACTICE_SLOTS = ["4:00 PM", "5:00 PM"];
const PRACTICE_CAPACITY = 5;

// Apparatus a student can practise on. Chosen after the time, for both
// Studio Practice and Private Class.
const APPARATUS_OPTIONS = [
  "Pole - Static",
  "Pole - Spinny",
  "Silks",
  "Hoop",
  "Hammock"
];
// ── Private Class ─────────────────────────────────────────────────────
// Mirrors Studio Practice but 1 student per hour, Mon-Sat only.
const PRIVATE_SLOTS = [
  "9:00 AM",
  "10:00 AM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM"
];
const PRIVATE_CAPACITY = 1;
const [privateBookings, setPrivateBookings] = useState([]);
const [studentPrivate, setStudentPrivate] = useState([]);
const [privateDate, setPrivateDate] = useState("");
const [privateSlot, setPrivateSlot] = useState("");
const [privateApparatus, setPrivateApparatus] = useState("");
const [privateLoading, setPrivateLoading] = useState(false);
const [practiceBookings, setPracticeBookings] = useState([]);
const [studentPractice, setStudentPractice] = useState([]);
const [practiceDate, setPracticeDate] = useState("");
const [practiceSlot, setPracticeSlot] = useState("");
const [practiceApparatus, setPracticeApparatus] = useState("");
const [practiceLoading, setPracticeLoading] = useState(false);
  const [specialClasses, setSpecialClasses] = useState([]);
  const today = new Date();
  const [adminView, setAdminView] = useState("upcoming");
const [studentView, setStudentView] = useState("upcoming");
  const [showAdminLogin, setShowAdminLogin] = useState(
  localStorage.getItem("legacyAdminDevice") === "true"
);
const displayedDate = new Date(
  today.getFullYear(),
  today.getMonth() + calendarMonthOffset,
  1
);

// Classes stay available through December 2027.
const maxCalendarOffset =
  (2027 - today.getFullYear()) * 12 + (11 - today.getMonth());

const currentMonthName = displayedDate.toLocaleString("default", {
  month: "long"
});

const currentYear = displayedDate.getFullYear();

const daysInCurrentMonth = new Date(
  currentYear,
  displayedDate.getMonth() + 1,
  0
).getDate();

const firstDayOfMonth = new Date(
  currentYear,
  displayedDate.getMonth(),
  1
).getDay();

const adjustedFirstDay =
  firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const [student, setStudent] = useState({
    fullName: "",
    email: "",
    phone: "",
    emergencyPerson: "",
    emergencyPhone: "",
    password: ""
  });

function handleStudentChange(e) {
  setStudent({
    ...student,
    [e.target.name]: e.target.value
  });
}

// Phone fields: block anything that isn't part of a phone number as it's
// typed, so a stray letter never reaches Supabase in the first place.
function handlePhoneChange(e) {
  const cleaned = e.target.value.replace(/[^\d+\-() ]/g, "");

  setStudent({
    ...student,
    [e.target.name]: cleaned
  });
}
async function loadSpecialClasses() {
  const { data, error } = await supabase
    .from("special_classes")
    .select("*")
    .eq("is_active", true);

  if (error) {
    console.log(error);
    return;
  }

  setSpecialClasses(data || []);
}
async function loadBookings() {
  const { data, error } = await supabase
    .from("Bookings")
    .select("*");

  if (error) {
    console.log(error);
    return;
  }

  const slotMap = {};

  data.forEach((booking) => {
    const key = `${booking.Booking_date}-${booking.Class_name}`;

    slotMap[key] = (slotMap[key] || 0) + 1;
  });

  setBookedSlots(slotMap);
}
  async function loadTotalStudents() {
  const { count, error } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true });

  if (error) {
    console.log(error);
    return;
  }

  setTotalStudents(count || 0);
}
async function loadAdminBookings() {
  const { data, error } = await supabase
    .from("Bookings")
    .select("*");

  if (error) {
    console.log(error);
    return;
  }

  const monthOrder = {
    January: 1,
    February: 2,
    March: 3,
    April: 4,
    May: 5,
    June: 6,
    July: 7,
    August: 8,
    September: 9,
    October: 10,
    November: 11,
    December: 12
  };

  const today = new Date();
  const currentMonth = today.toLocaleString("default", { month: "long" });
  const currentDay = today.getDate();

  const futureBookings = (data || []).filter((booking) => {
    const [month, day] = booking.Booking_date.split("-");
    const bookingMonthNumber = monthOrder[month];
    const currentMonthNumber = monthOrder[currentMonth];

    return (
      bookingMonthNumber > currentMonthNumber ||
      (bookingMonthNumber === currentMonthNumber && Number(day) >= currentDay)
    );
  });

  futureBookings.sort((a, b) => {
    const [monthA, dayA] = a.Booking_date.split("-");
    const [monthB, dayB] = b.Booking_date.split("-");

    if (monthOrder[monthA] !== monthOrder[monthB]) {
      return monthOrder[monthA] - monthOrder[monthB];
    }

    return Number(dayA) - Number(dayB);
  });

  setAdminBookings(futureBookings);
}

async function loadStudentBookings(emailOverride = null) {
  const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
  const email = emailOverride || studentData?.email;

  if (!email) {
    setStudentBookings([]);
    return;
  }

  const { data, error } = await supabase
    .from("Bookings")
    .select("*")
    .eq("Student_email", email);

  if (error) {
    console.log(error);
    setStudentBookings([]);
    return;
  }

  const monthOrder = {
    January: 1,
    February: 2,
    March: 3,
    April: 4,
    May: 5,
    June: 6,
    July: 7,
    August: 8,
    September: 9,
    October: 10,
    November: 11,
    December: 12
  };

  const today = new Date();
  const currentMonth = today.toLocaleString("default", { month: "long" });
  const currentDay = today.getDate();

  const upcomingBookings = (data || []).filter((booking) => {
    const [month, day] = booking.Booking_date.split("-");
    const bookingMonthNumber = monthOrder[month];
    const currentMonthNumber = monthOrder[currentMonth];

    return (
      bookingMonthNumber > currentMonthNumber ||
      (bookingMonthNumber === currentMonthNumber && Number(day) >= currentDay)
    );
  });

  upcomingBookings.sort((a, b) => {
    const [monthA, dayA] = a.Booking_date.split("-");
    const [monthB, dayB] = b.Booking_date.split("-");

    if (monthOrder[monthA] !== monthOrder[monthB]) {
      return monthOrder[monthA] - monthOrder[monthB];
    }

    return Number(dayA) - Number(dayB);
  });

setStudentBookings(upcomingBookings);
}

async function loadStudentWaitlist(emailOverride = null) {
  const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
  const email = emailOverride || studentData?.email;

  if (!email) {
    setStudentWaitlist([]);
    return;
  }

  const { data, error } = await supabase
    .from("Waitlist")
    .select("*")
    .eq("Student_email", email);

  if (error) {
    console.log(error);
    setStudentWaitlist([]);
    return;
  }

  setStudentWaitlist(data || []);
}
// Month order, for turning "November-14" back into a sortable date.
const MONTH_ORDER = {
  January: 1,
  February: 2,
  March: 3,
  April: 4,
  May: 5,
  June: 6,
  July: 7,
  August: 8,
  September: 9,
  October: 10,
  November: 11,
  December: 12
};

// A waitlist entry is stale once its class date has passed. Compared
// against today, so yesterday's entries stop cluttering the admin view.
function isWaitlistEntryStale(bookingDate) {
  if (!bookingDate) return true;

  const [monthName, dayPart] = String(bookingDate).split("-");
  const monthNum = MONTH_ORDER[monthName];
  const day = Number(dayPart);

  if (!monthNum || !day) return false;

  const today = new Date();
  const entry = new Date(today.getFullYear(), monthNum - 1, day, 23, 59, 59);

  return entry < today;
}

async function loadAdminWaitlist() {
  const { data, error } = await supabase
    .from("Waitlist")
    .select("*");

  if (error) {
    console.log(error);
    return;
  }

  const rows = data || [];

  // Delete anything whose class date has already passed, so the admin
  // waitlist only ever shows entries still worth acting on.
  const stale = rows.filter((item) =>
    isWaitlistEntryStale(item.Booking_date)
  );

  if (stale.length > 0) {
    const staleIds = stale.map((item) => item.id);

    const { error: deleteError } = await supabase
      .from("Waitlist")
      .delete()
      .in("id", staleIds);

    if (deleteError) {
      console.log("Stale waitlist delete failed:", deleteError);
    } else {
      await loadStudentWaitlist();
    }
  }

  setAdminWaitlist(
    rows.filter((item) => !isWaitlistEntryStale(item.Booking_date))
  );
}

// ── Studio Practice data ──────────────────────────────────────────────
async function loadPracticeBookings() {
  const { data, error } = await supabase
    .from("practice_bookings")
    .select("*");

  if (error) {
    console.log(error);
    return;
  }

  setPracticeBookings(data || []);
}

async function loadStudentPractice(emailOverride = null) {
  const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
  const email = emailOverride || studentData?.email;

  if (!email) {
    setStudentPractice([]);
    return;
  }

  const { data, error } = await supabase
    .from("practice_bookings")
    .select("*")
    .eq("student_email", email);

  if (error) {
    console.log(error);
    setStudentPractice([]);
    return;
  }

  setStudentPractice(data || []);
}

// ISO date (YYYY-MM-DD) for a Date. Local, not UTC — a UTC conversion
// would shift the day for anything booked after 4pm Manila time.
function toISODate(d) {
  return (
    `${d.getFullYear()}-` +
    `${String(d.getMonth() + 1).padStart(2, "0")}-` +
    `${String(d.getDate()).padStart(2, "0")}`
  );
}

// Book a Studio Practice slot. Costs 1 credit, same as a class.
async function bookPractice(isoDate, slot, dayObj, apparatus) {
  const studentData =
    JSON.parse(localStorage.getItem("legacyStudent")) || student;

  const slotHour = slot === "4:00 PM" ? 16 : 17;

  const slotDateTime = new Date(
    dayObj.getFullYear(),
    dayObj.getMonth(),
    dayObj.getDate(),
    slotHour,
    0,
    0
  );

  // Same gate as classes: expiry checked against the slot's own date.
  if (await guardBookingEligibility(studentData.email, slotDateTime)) {
    return;
  }

  if (slotDateTime <= new Date()) {
    alert("That practice slot has already passed.");
    return;
  }

  // Re-count from the server, so a stale local list can't oversell a slot.
  setPracticeLoading(true);

  const { data: freshRows, error: freshError } = await supabase
    .from("practice_bookings")
    .select("practice_date, practice_slot, student_email")
    .eq("practice_date", isoDate)
    .eq("practice_slot", slot);

  setPracticeLoading(false);

  if (freshError) {
    console.log(freshError);
    alert("Could not check availability. Please try again.");
    return;
  }

  const taken = (freshRows || []).length;
  const alreadyMine = (freshRows || []).some(
    (r) => r.student_email === studentData.email
  );

  if (alreadyMine) {
    alert("You have already booked this practice slot.");
    return;
  }

  if (taken >= PRACTICE_CAPACITY) {
    alert(
      "Sorry, this practice slot is now full.\n\n" +
        "Someone else booked the last space while you were confirming. " +
        "Please choose another time or date."
    );
    await loadPracticeBookings();
    return;
  }

  const confirmed = window.confirm(
    `Confirm Studio Practice\n\n` +
      `Date: ${dayObj.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      })}\n` +
      `Time: ${slot}\n` +
      `Apparatus: ${apparatus}\n\n` +
      `Do you wish to continue?`
  );

  if (!confirmed) return;

  const { error } = await supabase.from("practice_bookings").insert([
    {
      student_name: studentData.fullName,
      student_email: studentData.email,
      practice_date: isoDate,
      practice_slot: slot,
      apparatus: apparatus
    }
  ]);

  if (error) {
    console.log(error);
    alert("Practice booking failed. Please try again.");
    return;
  }

  // Deduct the credit — unless this is an unlimited pass.
  const { data: typeRow } = await supabase
    .from("students")
    .select("package_type")
    .eq("email", studentData.email)
    .single();

  const isUnlimitedPass = typeRow?.package_type === "unlimited";

  const newCredits = isUnlimitedPass
    ? Number(credits) || 0
    : (Number(credits) || 0) - 1;

  const updateData = { credits: newCredits };

  if (!isUnlimitedPass && newCredits <= 0) {
    updateData.package_expiry = null;
    updateData.package_type = null;
    setPackageExpiry(null);
    setPackageType(null);
  }

  const { error: creditError } = await supabase
    .from("students")
    .update(updateData)
    .eq("email", studentData.email);

  if (creditError) {
    console.log("Practice credit update error:", creditError);
  }

  setCredits(newCredits);

  await loadPracticeBookings();
  await loadStudentPractice(studentData.email);

  const { data: refreshed } = await supabase
    .from("students")
    .select("credits, package_expiry, package_type")
    .eq("email", studentData.email)
    .single();

  if (refreshed) {
    await syncPackageOnRead(studentData.email, refreshed);
  }

  alert(
    `Studio Practice confirmed.\n\n` +
      `${dayObj.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      })} at ${slot}.`
  );

  // Back to the dashboard once they dismiss the confirmation, so the new
  // slot shows in MY PRACTICE SLOTS straight away.
  setPracticeDate("");
  rememberBookingPage("");
  setPage("chooseClass");
}

// How many are already booked into a given date + slot.
function practiceCountFor(isoDate, slot) {
  return practiceBookings.filter(
    (b) => b.practice_date === isoDate && b.practice_slot === slot
  ).length;
}

// The Self Studio Practice booking window, written at purchase and kept in
// localStorage. Inferring it from packageExpiry greyed out the whole
// calendar whenever the expiry was missing or not exactly 7 days out.
// Source of truth is the stored purchase day; we keep 7 days open from it.
function practiceWindow() {
  const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
  const key = studentData?.email
    ? `legacyPracticeStart_${studentData.email}`
    : null;

  const stored = key ? localStorage.getItem(key) : null;

  if (!stored) return null;

  const start = new Date(`${stored}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;

  const end = new Date(start);
  end.setDate(end.getDate() + 6); // 7 days total, counting the purchase day
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

// ── Private Class data ────────────────────────────────────────────────
async function loadPrivateBookings() {
  const { data, error } = await supabase
    .from("private_bookings")
    .select("*");

  if (error) {
    console.log(error);
    return;
  }

  setPrivateBookings(data || []);
}

async function loadStudentPrivate(emailOverride = null) {
  const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
  const email = emailOverride || studentData?.email;

  if (!email) {
    setStudentPrivate([]);
    return;
  }

  const { data, error } = await supabase
    .from("private_bookings")
    .select("*")
    .eq("student_email", email);

  if (error) {
    console.log(error);
    setStudentPrivate([]);
    return;
  }

  setStudentPrivate(data || []);
}

// The Private Class window runs 7 days from its own purchase, stored
// separately from the practice window so the two cannot overwrite.
function privateWindow() {
  const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
  const key = studentData?.email
    ? `legacyPrivateStart_${studentData.email}`
    : null;

  const stored = key ? localStorage.getItem(key) : null;
  if (!stored) return null;

  const start = new Date(`${stored}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;

  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

// Same rules as practice, but Monday-Saturday only.
function isPrivateBookable(d) {
  const window = privateWindow();
  if (!window) return false;

  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (day < window.start) return false;
  if (day > window.end) return false;
  if (day.getDay() === 0) return false;

  const today = new Date();
  if (day < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    return false;
  }

  return true;
}

// Maps a private slot label to its 24-hour start hour. Kept next to the
// other slot helpers so the dropdown and the booking agree on the time.
const PRIVATE_SLOT_HOURS = {
  "9:00 AM": 9,
  "10:00 AM": 10,
  "1:00 PM": 13,
  "2:00 PM": 14,
  "3:00 PM": 15
};

// True once a slot's start time has gone by. Only meaningful for today —
// future dates are never past.
function isPrivateSlotPast(isoDate, slot) {
  if (!isoDate) return false;

  const hour = PRIVATE_SLOT_HOURS[slot];
  if (hour === undefined) return false;

  const day = new Date(`${isoDate}T00:00:00`);
  const slotStart = new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    hour,
    0,
    0
  );

  return slotStart <= new Date();
}

function privateCountFor(isoDate, slot) {
  return privateBookings.filter(
    (b) => b.private_date === isoDate && b.private_slot === slot
  ).length;
}

// Book a Private Class. 1 student per hour, costs 1 credit.
async function bookPrivate(isoDate, slot, apparatus) {
  const studentData =
    JSON.parse(localStorage.getItem("legacyStudent")) || student;

  const hourMap = {
    "9:00 AM": 9,
    "10:00 AM": 10,
    "1:00 PM": 13,
    "2:00 PM": 14,
    "3:00 PM": 15
  };

  const dayObj = new Date(`${isoDate}T00:00:00`);

  const slotDateTime = new Date(
    dayObj.getFullYear(),
    dayObj.getMonth(),
    dayObj.getDate(),
    hourMap[slot] ?? 9,
    0,
    0
  );

  if (await guardBookingEligibility(studentData.email, slotDateTime)) {
    return;
  }

  if (slotDateTime <= new Date()) {
    alert("That private class slot has already passed.");
    return;
  }

  setPrivateLoading(true);

  const { data: freshRows, error: freshError } = await supabase
    .from("private_bookings")
    .select("private_date, private_slot, student_email")
    .eq("private_date", isoDate)
    .eq("private_slot", slot);

  setPrivateLoading(false);

  if (freshError) {
    console.log(freshError);
    alert("Could not check availability. Please try again.");
    return;
  }

  const taken = (freshRows || []).length;
  const alreadyMine = (freshRows || []).some(
    (r) => r.student_email === studentData.email
  );

  if (alreadyMine) {
    alert("You have already booked this private class slot.");
    return;
  }

  if (taken >= PRIVATE_CAPACITY) {
    alert(
      "Sorry, this private class slot is taken.\n\n" +
        "Please choose another time or date."
    );
    await loadPrivateBookings();
    return;
  }

  const confirmed = window.confirm(
    `Confirm Private Class\n\n` +
      `Date: ${dayObj.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      })}\n` +
      `Time: ${slot}\n` +
      `Apparatus: ${apparatus}\n\n` +
      `Note: To add another student there will be additional P500.00, ` +
      `please contact the studio.\n\n` +
      `Do you wish to continue?`
  );

  if (!confirmed) return;

  const { error } = await supabase.from("private_bookings").insert([
    {
      student_name: studentData.fullName,
      student_email: studentData.email,
      private_date: isoDate,
      private_slot: slot,
      apparatus: apparatus
    }
  ]);

  if (error) {
    console.log(error);
    alert("Private class booking failed. Please try again.");
    return;
  }

  const { data: typeRow } = await supabase
    .from("students")
    .select("package_type")
    .eq("email", studentData.email)
    .single();

  const isUnlimitedPass = typeRow?.package_type === "unlimited";

  const newCredits = isUnlimitedPass
    ? Number(credits) || 0
    : (Number(credits) || 0) - 1;

  const updateData = { credits: newCredits };

  if (!isUnlimitedPass && newCredits <= 0) {
    updateData.package_expiry = null;
    updateData.package_type = null;
    setPackageExpiry(null);
    setPackageType(null);
  }

  const { error: creditError } = await supabase
    .from("students")
    .update(updateData)
    .eq("email", studentData.email);

  if (creditError) {
    console.log("Private credit update error:", creditError);
  }

  setCredits(newCredits);

  await loadPrivateBookings();
  await loadStudentPrivate(studentData.email);

  const { data: refreshed } = await supabase
    .from("students")
    .select("credits, package_expiry, package_type")
    .eq("email", studentData.email)
    .single();

  if (refreshed) {
    await syncPackageOnRead(studentData.email, refreshed);
  }

  alert(
    `Private Class confirmed.\n\n` +
      `${dayObj.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      })} at ${slot}.`
  );

  setPrivateDate("");
  setPrivateSlot("");
  rememberBookingPage("");
  setPage("chooseClass");
}

// A date is bookable when it falls inside the purchased window and is not
// in the past. Sundays are closed.
function isPracticeBookable(d) {
  const window = practiceWindow();

  if (!window) return false;

  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (day < window.start) return false;
  if (day > window.end) return false;

  if (day.getDay() === 0) return false;

  // Today's slots may still be bookable — bookPractice does the time check.
  const today = new Date();
  if (day < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    return false;
  }

  return true;
}

function saveStudentInfo() {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    !student.fullName ||
    !student.email ||
    !student.phone ||
    !student.emergencyPerson ||
    !student.emergencyPhone
  ) {
    alert("Please complete all required fields.");
    return;
  }

  if (!emailPattern.test(student.email)) {
    alert("Please enter a valid email address.");
    return;
  }

  const phonePattern = /^[+]?[\d\s\-()]{7,15}$/;

  if (!phonePattern.test(student.phone.trim())) {
    alert("Please enter a valid phone number.");
    return;
  }

  if (!phonePattern.test(student.emergencyPhone.trim())) {
    alert("Please enter a valid emergency contact number.");
    return;
  }

  setPage("waiver");
}

async function savePassword() {
  if (!student.password) {
    alert("Please create a password.");
    return;
  }
const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();
setVerificationCode(generatedCode);
  
const { error } = await supabase
  .from("students")
  .insert([
    {
      full_name: student.fullName,
      email: student.email.trim().toLowerCase(),
      phone: student.phone,
      emergency_person: student.emergencyPerson,
      emergency_phone: student.emergencyPhone,
      password: student.password,
      verified: false,
      verification_code: generatedCode
    }
  ]);

if (error) {
  console.log(error);

  if (
    error.message?.toLowerCase().includes("duplicate") ||
    error.code === "23505"
  ) {
    alert(
      "This email already exists. Please login instead."
    );
    setPage("login");
    return;
  }

  alert("Account could not be created.");
  return;
}

const response = await fetch("/api/send-verification-code", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    email: student.email.trim().toLowerCase(),
    code: generatedCode
  })
});

if (!response.ok) {
  alert("Verification email could not be sent.");
  return;
}

// Remember who is mid-signup so a reload / closed tab can come back
// to the code screen instead of dropping them on login.
localStorage.setItem(
  "legacyPendingVerify",
  student.email.trim().toLowerCase()
);

setPage("verifyEmail");}
  
async function resetStudentPassword() {
  if (!resetEmail || !resetPassword) {
    alert("Please enter your email and new password.");
    return;
  }

  const { data: existingStudent, error: findError } = await supabase
    .from("students")
    .select("id")
    .eq("email", resetEmail.trim().toLowerCase())
    .single();

  if (findError || !existingStudent) {
    alert("No account found with that email.");
    return;
  }

  const { error: updateError } = await supabase
    .from("students")
    .update({ password: resetPassword })
    .eq("email", resetEmail.trim().toLowerCase());

  if (updateError) {
    alert("Password reset failed. Please try again.");
    return;
  }

  alert("Password updated successfully. Please login.");
  setResetEmail("");
  setResetPassword("");
  setPage("login");
}
async function loginStudent() {
  const { data, error } = await supabase
    .from("students")
    .select("*")
    .eq("email", loginEmail)
    .single();

  if (error || !data) {
    alert("No account found. Please sign up first.");
    return;
  }

  if (loginPassword !== data.password) {
    alert("Incorrect password.");
    return;
  }
  if (!data.verified) {
  alert("Please verify your email before logging in.");
  return;
}
localStorage.removeItem("legacyStudent");
setStudentBookings([]);
setCredits(0);
  localStorage.removeItem("legacyAdmin");
  
  localStorage.setItem(
    "legacyStudent",
    JSON.stringify({
      fullName: data.full_name,
      email: data.email,
      phone: data.phone,
      emergencyPerson: data.emergency_person,
      emergencyPhone: data.emergency_phone
    })
  );
setIsLoggedIn(true);
setStudentBookings([]);

// Expiry check uses the same rule as the booking gate, so a package
// that expires today is still valid until 23:59.
if (isPackageExpired(data.package_expiry)) {
  await clearExpiredPackage(data.email);
  alert("Your package has expired. Please purchase a new package.");
} else {
  setCredits(Number(data.credits) || 0);
  setPackageExpiry(data.package_expiry || null);
  setPackageType(data.package_type || null);
}

await loadStudentBookings(data.email);
await loadStudentWaitlist(data.email);
await loadPracticeBookings();
await loadStudentPractice(data.email);
await loadPrivateBookings();
await loadStudentPrivate(data.email);
alert("Login successful!");
setPage("chooseClass");
}
  // ── Package expiry: single source of truth ──────────────────────────────
  // Returns "active" | "expired" | "none"
  function getPackageStatus(packageExpiryValue) {
    if (!packageExpiryValue) return "none";

    const expiry = new Date(packageExpiryValue);
    if (Number.isNaN(expiry.getTime())) return "none";

    // Valid through the end of the expiry day, not until midnight.
    expiry.setHours(23, 59, 59, 999);

    return new Date() > expiry ? "expired" : "active";
  }

  function isPackageExpired(packageExpiryValue) {
    return getPackageStatus(packageExpiryValue) === "expired";
  }

  // Clears the stale package everywhere so UI and DB can never disagree.
  async function clearExpiredPackage(email) {
    await supabase
      .from("students")
      .update({ credits: 0, package_expiry: null, package_type: null })
      .eq("email", email);

    setCredits(0);
    setPackageExpiry(null);
    setPackageType(null);
  }

  // Signup was interrupted (closed tab, went to email, WebView reloaded).
  // Restore the pending signup so they land on the code screen with their
  // email intact, instead of being dropped on login.
  // Remember which scheduling page the student is on, so closing the tab
  // and coming back returns them there instead of the dashboard. Mirrors
  // how legacyPendingVerify restores the email-verification screen.
  function rememberBookingPage(pageName) {
    const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
    if (!studentData?.email) return;

    localStorage.setItem(
      `legacyBookingPage_${studentData.email}`,
      pageName
    );
  }

  // Return the student to the scheduling page they were last on, so a
  // closed tab or reload doesn't drop them back to the dashboard.
  function restoreBookingPage() {
    const studentData = JSON.parse(localStorage.getItem("legacyStudent"));
    if (!studentData?.email) return;

    const saved = localStorage.getItem(
      `legacyBookingPage_${studentData.email}`
    );

    if (saved === "practice" || saved === "privateClass") {
      setPage(saved);
    }
  }

  async function restorePendingVerification() {
    const pendingVerify = localStorage.getItem("legacyPendingVerify");

    if (!pendingVerify) return;

    setStudent((prev) => ({ ...prev, email: pendingVerify }));

    const { data: pendingStudent } = await supabase
      .from("students")
      .select("verified")
      .eq("email", pendingVerify)
      .maybeSingle();

    if (pendingStudent && !pendingStudent.verified) {
      setPage("verifyEmail");
    } else if (pendingStudent?.verified) {
      localStorage.removeItem("legacyPendingVerify");
      setPage("login");
    }
  }

  // Run on EVERY read of "credits, package_expiry". If the package has
  // lapsed, zero the credits in Supabase and return the cleared values,
  // so a refresh can't leave a dead package looking alive.
  async function syncPackageOnRead(email, row) {
    const safe = {
      credits: Number(row?.credits) || 0,
      package_expiry: row?.package_expiry || null,
      package_type: row?.package_type || null
    };

    if (!email || !safe.package_expiry) {
      // Already clear: just keep local state honest.
      setCredits(safe.credits);
      setPackageExpiry(safe.package_expiry);
      setPackageType(safe.package_type);
      return safe;
    }

    if (isPackageExpired(safe.package_expiry)) {
      await clearExpiredPackage(email);
      return { credits: 0, package_expiry: null, package_type: null };
    }

    setCredits(safe.credits);
    setPackageExpiry(safe.package_expiry);
    setPackageType(safe.package_type);
    return safe;
  }

  // End of the expiry day, as a Date. Null when there is no usable expiry.
  function getPackageExpiryEnd(packageExpiryValue) {
    if (!packageExpiryValue) return null;

    const expiry = new Date(packageExpiryValue);
    if (Number.isNaN(expiry.getTime())) return null;

    expiry.setHours(23, 59, 59, 999);
    return expiry;
  }

  function formatBookingDate(date) {
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  }

  // Gate every booking path. Call BEFORE any insert or email.
  // classDate is the Date of the class being booked; a package must still
  // be valid on that day, not merely valid at the moment of the click.
  // Returns true when the caller must stop.
  async function guardBookingEligibility(email, classDate = null) {
    const { data, error } = await supabase
      .from("students")
      .select("credits, package_expiry, package_type")
      .eq("email", email)
      .single();

    if (error || !data) {
      console.log(error);
      alert("We could not verify your package. Please sign in again.");
      return true;
    }

    const isUnlimited = data.package_type === "unlimited";
    const studentCredits = Number(data.credits) || 0;

    // If student has remaining credits, their credits must allow them to book
    // even if package_expiry was not yet set by an external webhook.
    const status = getPackageStatus(data.package_expiry);

    if (status !== "active") {
      // A lapsed pass is lapsed. Clear it and send them to buy one — this
      // applies to unlimited passes too, whose only limit is the expiry.
      if (status === "expired") {
        await clearExpiredPackage(email);
        alert(
          isUnlimited
            ? "Your unlimited pass has expired. Please purchase a new pass to book a class."
            : "Your package has expired. Please purchase a new package to book a class."
        );
        setPage("packages");
        return true;
      }

      // No expiry recorded. An unlimited pass must still be live, so if the
      // expiry is missing the pass is treated as ended — the purchase always
      // writes one, and the nightly sweep nulls it once it lapses. No
      // backfill: writing a fresh 7 days here would revive a swept pass.
      if (isUnlimited) {
        await clearExpiredPackage(email);
        alert(
          "Your unlimited pass has ended. Please purchase a new pass to book a class."
        );
        setPage("packages");
        return true;
      } else if (studentCredits > 0) {
        // A credit pack with credits left is usable; give it a fresh window
        // rather than bouncing a student who has paid.
        const fallbackExpiry = new Date();
        fallbackExpiry.setDate(fallbackExpiry.getDate() + 7);

        await supabase
          .from("students")
          .update({
            package_expiry: fallbackExpiry.toISOString(),
            package_type: data.package_type || "credits"
          })
          .eq("email", email);

        data.package_expiry = fallbackExpiry.toISOString();
      } else {
        setCredits(studentCredits);
        alert("You do not have an active package. Please choose a package first.");
        setPage("packages");
        return true;
      }
    }

    // The package is active today — but the class being booked may fall
    // after the expiry day. Compare the class date, not "now".
    if (classDate) {
      const expiryEnd = getPackageExpiryEnd(data.package_expiry);
      const classDay = new Date(classDate);
      classDay.setHours(23, 59, 59, 999);

      if (expiryEnd && classDay > expiryEnd) {
        setCredits(Number(data.credits) || 0);
        setPackageExpiry(data.package_expiry);
        alert(
          "That class falls outside your package.\n\n" +
            `Your package is valid until ${formatBookingDate(expiryEnd)}.\n` +
            `This class is on ${formatBookingDate(classDay)}.\n\n` +
            "Please choose an earlier class, or purchase a new package."
        );
        return true;
      }
    }

    // Unlimited passes have no credit balance to run down — the expiry is
    // the only limit, and it was already checked above.
    if (!isUnlimited && (Number(data.credits) || 0) <= 0) {
      setCredits(0);
      alert("You do not have enough credits. Please choose a package first.");
      setPage("packages");
      return true;
    }

    setCredits(Number(data.credits) || 0);
    setPackageExpiry(data.package_expiry);
    setPackageType(data.package_type || null);
    return false;
  }

  async function buyPackage(pkg) {
  try {
  // Testing bypass. The admin dashboard has no pricing section, so the
  // studio tests purchases from the normal Packages page — which means the
  // URL flag has to work. Gated on a passphrase so it can't be guessed.
  const testParams = new URLSearchParams(window.location.search);

  const isTester =
    localStorage.getItem("legacyAdmin") === "true" ||
    testParams.get("test") === "legacy2026";

  if (pkg.isTest || isTester) {
  const studentData =
    JSON.parse(localStorage.getItem("legacyStudent")) || student;

  await fetch("/api/send-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      studentName: studentData.fullName,
      studentEmail: studentData.email,
      packageName: pkg.name,
      className: "Test package selected",
      amount: "FREE",
      credits: pkg.credits,
      expiry: pkg.expiry || "30 Days"
    })
  });

const packageCredits = pkg.credits || 0;

// Honour the card's own validity instead of assuming 30 days.
const validDays = Number(pkg.expiryDays) || 30;

const expiryDate = new Date();
expiryDate.setDate(expiryDate.getDate() + validDays);

// Self Studio Practice: record the purchase day so the practice calendar
// opens exactly 6 days from it, rather than inferring from the expiry.
if (pkg.name === "Self Studio Practice") {
  localStorage.setItem(
    `legacyPracticeStart_${studentData.email}`,
    toISODate(new Date())
  );
}

// Private Class: its own 7-day window, stored separately so the two
// purchase days can't overwrite each other.
if (pkg.name === "Private Class") {
  localStorage.setItem(
    `legacyPrivateStart_${studentData.email}`,
    toISODate(new Date())
  );
}

const { error: testPackageError } = await supabase
  .from("students")
  .update({
    credits: packageCredits,
    package_expiry: expiryDate.toISOString(),
    package_type: pkg.unlimited ? "unlimited" : "credits"
  })
  .eq("email", studentData.email);

if (testPackageError) {
  console.log("Test package update error:", testPackageError);
}

setCredits(packageCredits);
setPackageType(pkg.unlimited ? "unlimited" : "credits");

localStorage.setItem(
  `legacyCredits_${studentData.email}`,
  packageCredits
);

localStorage.setItem(
  `legacyExpiry_${studentData.email}`,
  expiryDate.toISOString()
);

const isSelfPractice = pkg.name === "Self Studio Practice";
const isPrivateClass = pkg.name === "Private Class";

// Self Studio Practice is bought to book practice slots, so it sends the
// student straight to the calendar. Everything else keeps its own
// confirmation message.
if (isSelfPractice) {
  alert("1 hr added for Studio Self Practice. Please choose date and time.");
} else if (isPrivateClass) {
  alert("Private Class confirmed. Please select date and time.");
} else {
  alert(
    pkg.unlimited
      ? `${pkg.name} confirmed. Your pass is active until ${expiryDate.toLocaleDateString()}.`
      : `${pkg.name} confirmed. ${packageCredits} credits added.`
  );
}

rememberBookingPage(
  isSelfPractice ? "practice" : isPrivateClass ? "privateClass" : ""
);

setPage(
  isSelfPractice ? "practice" : isPrivateClass ? "privateClass" : "chooseClass"
);
return;
}
    const studentData =
      JSON.parse(localStorage.getItem("legacyStudent")) || student;

    localStorage.setItem("legacySelectedPackage", JSON.stringify(pkg));

    const response = await fetch("/api/create-checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        packageName: pkg.name,
        amount: pkg.amount,
        studentName: studentData.fullName,
        studentEmail: studentData.email
      })
    });

    const data = await response.json();

    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
    } else {
      alert("Checkout failed. Please try again.");
    }
  } catch (error) {
    console.log(error);
    alert("Payment error. Please try again.");
  }
}
  return (    <div style={app}>
{/* NAVBAR */}
<div style={navbar}>
  <div>
    <img
      src="/1.png"
      alt="Legacy Pole & Aerial Studio"
      style={{
        height: "80px",
        width: "auto",
        objectFit: "contain"
      }}
    />
  </div>

  <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: "15px",
    position: "relative"
  }}
>
  <span
  style={{
    color: "#000000",
    fontSize: "17px",
    fontWeight: "700",
    whiteSpace: "nowrap",
    textShadow: "0 1px 6px rgba(255,255,255,0.85)"
  }}
>
{localStorage.getItem("legacyAdmin") === "true"
  ? "Welcome, Admin"
  : isLoggedIn
  ? `Welcome, ${
      JSON.parse(localStorage.getItem("legacyStudent"))
        ?.fullName?.split(" ")[0] || ""
    }`
  : ""}
</span>
    <button
      onClick={() => setMenuOpen(!menuOpen)}
      style={menuButton}
    >
      ☰
    </button>

    {menuOpen && (
      <div style={mobileMenuOpen}>
        <button
          onClick={() => {
            setPage("home");
            setMenuOpen(false);
          }}
          style={navButton}
        >
          HOME
        </button>
{!isLoggedIn &&
 !localStorage.getItem("legacyAdmin") && (
  <>
    <button
      onClick={() => {
        setPage("classes");
        setMenuOpen(false);
      }}
      style={navButton}
    >
      CLASSES
    </button>

    <button
      onClick={() => {
        setPage("pricing");
        setMenuOpen(false);
      }}
      style={navButton}
    >
      PRICING
    </button>
  </>
)}
{!localStorage.getItem("legacyAdmin") && (
  <>
    <button
      onClick={() => {
        setPage("gallery");
        setMenuOpen(false);
      }}
      style={navButton}
    >
      GALLERY
    </button>

    <button
      onClick={() => {
        setPage("contact");
        setMenuOpen(false);
      }}
      style={navButton}
    >
      CONTACT US
    </button>
  </>
)}

{isLoggedIn && !localStorage.getItem("legacyAdmin") && (
  <>
    <button
      onClick={() => {
        setPage("chooseClass");
        setMenuOpen(false);
      }}
      style={navButton}
    >
      DASHBOARD
    </button>

    <button
      onClick={() => {
        setPage("packages");
        setMenuOpen(false);
      }}
      style={navButton}
    >
      PACKAGES
    </button>
  </>
)}

{localStorage.getItem("legacyAdmin") === "true" && (
  <button
    onClick={() => {
      setPage("adminDashboard");
      setMenuOpen(false);
    }}
    style={navButton}
  >
    ADMIN DASHBOARD
  </button>
)}  
        {!isLoggedIn &&
 !localStorage.getItem("legacyAdmin") && (
  <button
    onClick={() => {
      setPage("login");
      setMenuOpen(false);
    }}
    style={goldButton}
  >
    BOOK NOW
  </button>
)}
        {(isLoggedIn || localStorage.getItem("legacyAdmin")) && (
  <button
    onClick={() => {
      localStorage.removeItem("legacyStudent");
      localStorage.removeItem("legacyAdmin");

      setIsLoggedIn(false);
      setCredits(0);
      setStudentBookings([]);
      setAdminBookings([]);
      setMenuOpen(false);

      alert("You have been logged out.");
      setPage("home");
    }}
    style={{
      ...navButton,
      color: "#ff6b6b",
      fontWeight: "bold"
    }}
  >
    LOGOUT
  </button>
)}
      </div>
    )}
  </div>
</div>
{["home", "authChoice", "student", "login", "createPassword", "adminLogin"].includes(page) && (
  <div
    style={{
      width: "100%",
      maxWidth: "1400px",
      margin: "30px auto",
      padding: "20px",
      boxSizing: "border-box"
    }}
  >
    <div
      style={{
        width: "100%",
        height: "650px",
        borderRadius: "20px",
        overflow: "hidden",
        background: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}
    >
      <img
        src={["/trio.jpg", "/acechair.jpg", "/floor.jpg"][slideIndex]}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          transition: "all 0.5s ease"
        }}
      />
    </div>
  </div>
)}
      {/* HOME */}
{page === "home" && (
  <div>


    <section style={{ ...hero, gridTemplateColumns: "1fr", textAlign: "center" }}>
      <div style={{ ...heroLeft, alignItems: "center" }}>
        <p
  style={{
    ...goldSmallText,
    fontSize: "30px",
    letterSpacing: "9px",
    marginBottom: "4px"
  }}
>
  WELCOME TO LEGACY
</p>

        <h1 style={heroTitle}>
          Strength.
          <br />
          Elegance.
          <br />
          Legacy.
        </h1>

        <div style={goldLine} />

        <p style={paragraph}>
          A luxury pole and aerial studio designed for confidence,
          movement, empowerment, and artistry.
        </p>

        <button
          onClick={() => setPage("login")}
          style={goldButtonLarge}
        >
          BOOK YOUR CLASS
        </button>
      </div>
    </section>
  </div>
)}
            {/* LOGIN / SIGN UP CHOICE */}
    


      {/* STUDENT INFO */}
      {page === "student" && (
        <section style={centerPage}>
          <div style={formCard}>
            <p style={goldSmallText}>STUDENT INFORMATION</p>

            <h2 style={sectionHeading}>Create Account</h2>

            <input
              name="fullName"
              placeholder="Full Name"
              value={student.fullName}
              onChange={handleStudentChange}
              style={inputStyle}
            />

           <input
  type="email"
  name="email"
  placeholder="Email Address"
  value={student.email}
  onChange={handleStudentChange}
  style={inputStyle}
/>

            <input
  type="tel"
  inputMode="tel"
  name="phone"
  placeholder="Phone Number"
  value={student.phone}
  onChange={handlePhoneChange}
  style={inputStyle}
/>

            <input
              name="emergencyPerson"
              placeholder="Emergency Person"
              value={student.emergencyPerson}
              onChange={handleStudentChange}
              style={inputStyle}
            />

            <input
              type="tel"
              inputMode="tel"
              name="emergencyPhone"
              placeholder="Emergency Contact Number"
              value={student.emergencyPhone}
              onChange={handlePhoneChange}
              style={inputStyle}
            />
<button
  onClick={saveStudentInfo}
  disabled={
    !student.fullName ||
    !student.email ||
    !student.phone ||
    !student.emergencyPerson ||
    !student.emergencyPhone
  }
  style={{
    ...goldButtonLarge,
    width: "100%",
    marginTop: "10px",
    opacity:
      !student.fullName ||
      !student.email ||
      !student.phone ||
      !student.emergencyPerson ||
      !student.emergencyPhone
        ? 0.5
        : 1,
    cursor:
      !student.fullName ||
      !student.email ||
      !student.phone ||
      !student.emergencyPerson ||
      !student.emergencyPhone
        ? "not-allowed"
        : "pointer"
  }}
>
  CONTINUE
</button>
          </div>
        </section>
      )}
            {/* WAIVER */}
      {page === "waiver" && (
        <section style={centerPage}>
          <div
            style={{
              ...formCard,
              maxWidth: "900px"
            }}
          >
            <p style={goldSmallText}>STUDIO WAIVER</p>

            <h2 style={sectionHeading}>Liability Waiver</h2>

            <div style={waiverBox}>
              <p>
                I understand that participation in pole fitness, aerial arts,
                dance, flexibility training, strength conditioning, and related
                physical activities involves inherent risks including but not
                limited to falls, bruising, muscle injury, paralysis,
                disability, or death.
              </p>

              <p>
                I voluntarily assume all risks associated with participation in
                activities conducted by Legacy Pole & Aerial Studio.
              </p>

              <p>
                I certify that I am physically fit and capable of participating
                and that I have consulted a medical professional where
                necessary.
              </p>

              <p>
                I agree to disclose any injuries, pregnancy, medical condition,
                or physical limitation prior to participating.
              </p>

              <p>
                I release and discharge Legacy Pole & Aerial Studio, its owners,
                instructors, employees, contractors, and affiliates from all
                liability, claims, damages, or actions arising from
                participation in studio activities.
              </p>

              <p>
                I understand that all purchases are non-refundable unless
                otherwise required by law.
              </p>

              <p>
                I acknowledge that unsafe conduct, intoxication, harassment, or
                disruptive behavior may result in immediate removal from the
                premises without refund.
              </p>

              <p>
                I grant permission for photographs or videos taken during
                classes to be used for promotional purposes unless I notify the
                studio in writing.
              </p>

              <p>
                By proceeding, I confirm that I have read, understood, and
                voluntarily agree to this waiver and release of liability.
              </p>
            </div>

            <label style={checkboxLabel}>
              <input
                type="checkbox"
                checked={waiverAgreed}
                onChange={(e) => setWaiverAgreed(e.target.checked)}
              />

              I agree to the Liability Waiver
            </label>

            <button
              disabled={!waiverAgreed}
              onClick={() => setPage("createPassword")}
              style={{
                ...goldButtonLarge,
                width: "100%",
                marginTop: "25px",
                opacity: waiverAgreed ? 1 : 0.5,
                cursor: waiverAgreed ? "pointer" : "not-allowed"
              }}
            >
              CONTINUE
            </button>
          </div>
        </section>
      )}

      {/* CREATE PASSWORD */}
      {page === "createPassword" && (
        <section style={centerPage}>
          <div style={formCard}>
            <p style={goldSmallText}>ACCOUNT SECURITY</p>

            <h2 style={sectionHeading}>Create Username + Password</h2>

            <input
              value={student.email}
              readOnly
              style={inputStyle}
            />
<div
  style={{
    position: "relative",
    width: "100%",
    marginBottom: "16px"
  }}
>
  <input
    type={showPassword ? "text" : "password"}
    placeholder="Password"
value={student.password}
onChange={(e) =>
  setStudent({
    ...student,
    password: e.target.value
  })
}
    style={{
      ...inputStyle,
      marginBottom: "0",
      paddingRight: "55px"
    }}
  />

  <span
    onClick={() => setShowPassword(!showPassword)}
    style={{
      position: "absolute",
      right: "18px",
      top: "50%",
      transform: "translateY(-50%)",
      cursor: "pointer",
      color: "#c8a96b",
      fontSize: "20px"
    }}
  >
    {showPassword ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
  )}
  </span>
</div>

<button
  onClick={savePassword}
  style={{
    ...goldButtonLarge,
    width: "100%",
    marginTop: "10px"
  }}
>
  CONTINUE
</button>
            
          </div>
        </section>
      )}
            {/* LOGIN */}
      {page === "login" && (
        <section style={centerPage}>
          <div
            style={{
              ...formCard,
              background: "#ffffff",
              backdropFilter: "none",
              WebkitBackdropFilter: "none",
              border: "1px solid rgba(0,0,0,0.08)",
              boxShadow: "0 10px 40px rgba(0,0,0,0.12)",
              maxWidth: "560px"
            }}
          >
            <h2 style={{ ...sectionHeading, textAlign: "center", marginBottom: "30px" }}>
              Login
            </h2>

<input
  placeholder="Email Address"
  value={loginEmail}
  onChange={(e) => setLoginEmail(e.target.value)}
  style={{
    width: "100%",
    padding: "18px 22px",
    marginBottom: "16px",
    borderRadius: "14px",
    border: "1px solid rgba(0,0,0,0.15)",
    background: "#ffffff",
    color: "#000000",
    fontSize: "16px",
    boxSizing: "border-box"
  }}
/>

<div
  style={{
    position: "relative",
    width: "100%",
    marginBottom: "26px"
  }}
>
  <input
    type={showPassword ? "text" : "password"}
    placeholder="Password"
    value={loginPassword}
    onChange={(e) => setLoginPassword(e.target.value)}
    style={{
      width: "100%",
      padding: "18px 60px 18px 22px",
      borderRadius: "14px",
      border: "1px solid rgba(0,0,0,0.15)",
      background: "#ffffff",
      color: "#000000",
      fontSize: "16px",
      boxSizing: "border-box"
    }}
  />

  <span
    onClick={() => setShowPassword(!showPassword)}
    style={{
      position: "absolute",
      right: "20px",
      top: "50%",
      transform: "translateY(-50%)",
      cursor: "pointer",
      color: "#555555",
      fontSize: "22px",
      zIndex: 999
    }}
  >
    {showPassword ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
  )}
  </span>
</div>

<button
  onClick={loginStudent}
  style={{
    width: "100%",
    padding: "18px",
    marginTop: "6px",
    borderRadius: "999px",
    border: "none",
    background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
    color: "#050505",
    fontSize: "17px",
    fontWeight: "700",
    cursor: "pointer",
    boxShadow: "0 2px 4px rgba(0,0,0,0.12), 0 6px 18px rgba(242,170,184,0.4)"
  }}
>
  Log in
</button>
<button
  type="button"
  onClick={() => setPage("resetPassword")}
  style={{
    width: "100%",
    padding: "10px 0",
    marginTop: "8px",
    marginBottom: "18px",
    border: "none",
    background: "transparent",
    color: "#000000",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    textAlign: "center",
    textDecoration: "none"
  }}
>
  Forgot password?
</button>

<button
  type="button"
  onClick={() => setPage("student")}
  style={{
    width: "100%",
    padding: "18px",
    borderRadius: "999px",
    border: "2px solid #f2aab8",
    background: "transparent",
    color: "#c9738a",
    fontSize: "17px",
    fontWeight: "700",
    cursor: "pointer"
  }}
>
  Create new account
</button>
          </div>
        </section>
      )}
    {page === "resetPassword" && (
  <section style={centerPage}>
    <div style={formCard}>
      <p style={goldSmallText}>ACCOUNT RECOVERY</p>

      <h2 style={sectionHeading}>Reset Password</h2>

      <input
        type="email"
        placeholder="Registered Email Address"
        value={resetEmail}
        onChange={(e) => setResetEmail(e.target.value)}
        style={inputStyle}
      />

      <div
  style={{
    position: "relative",
    width: "100%",
    marginBottom: "16px"
  }}
>
  <input
    type={showResetPassword ? "text" : "password"}
    placeholder="New Password"
    value={resetPassword}
    onChange={(e) => setResetPassword(e.target.value)}
    style={{
      ...inputStyle,
      marginBottom: "0",
      paddingRight: "60px"
    }}
  />

  <span
    onClick={() => setShowResetPassword(!showResetPassword)}
    style={{
      position: "absolute",
      right: "20px",
      top: "50%",
      transform: "translateY(-50%)",
      cursor: "pointer",
      color: "#c8a96b",
      fontSize: "22px",
      zIndex: 999
    }}
  >
    {showResetPassword ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
  )}
  </span>
</div>

      <button
        onClick={resetStudentPassword}
        style={{
          ...goldButtonLarge,
          width: "100%",
          marginTop: "10px"
        }}
      >
        UPDATE PASSWORD
      </button>

      <button
        onClick={() => setPage("login")}
        style={{
          ...outlineButton,
          width: "100%",
          marginTop: "15px"
        }}
      >
        BACK TO LOGIN
      </button>
    </div>
  </section>
)}
    {/* VERIFY EMAIL */}
{page === "verifyEmail" && (
  <section style={centerPage}>
    <div style={formCard}>
      <p style={goldSmallText}>EMAIL VERIFICATION</p>

      <h2 style={sectionHeading}>Verify Your Email</h2>

      <p style={paragraph}>
        We sent a 6-digit code to your email. Enter it below to activate your account.
      </p>

      <input
        type="text"
        placeholder="Enter Verification Code"
        value={enteredCode}
        onChange={(e) => setEnteredCode(e.target.value)}
        style={{
          ...inputStyle,
          textAlign: "center",
          letterSpacing: "6px",
          fontSize: "22px"
        }}
      />

      <button
        onClick={async () => {
          if (!enteredCode) {
            alert("Please enter the verification code.");
            return;
          }

          const cleanEmail = student.email.trim().toLowerCase();

          const { data, error } = await supabase
            .from("students")
            .select("*")
            .eq("email", cleanEmail)
            .eq("verification_code", enteredCode.trim())
            .single();

          if (error || !data) {
            alert("Invalid verification code. Please try again.");
            return;
          }

          const { error: updateError } = await supabase
            .from("students")
            .update({
              verified: true,
              verification_code: null
            })
            .eq("email", cleanEmail);

          if (updateError) {
            alert("Verification failed. Please try again.");
            return;
          }

          alert("Email verified successfully. You can now login.");
          localStorage.removeItem("legacyPendingVerify");
          setEnteredCode("");
          setPage("login");
        }}
        style={{
          ...goldButtonLarge,
          width: "100%",
          marginTop: "10px"
        }}
      >
        VERIFY EMAIL
      </button>

      <button
        type="button"
        onClick={async () => {
          const newCode = Math.floor(100000 + Math.random() * 900000).toString();
          const cleanEmail = student.email.trim().toLowerCase();

          const { error } = await supabase
            .from("students")
            .update({ verification_code: newCode })
            .eq("email", cleanEmail);

          if (error) {
            alert("Could not resend code. Please try again.");
            return;
          }

          await fetch("/api/send-verification-code", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              email: cleanEmail,
              code: newCode
            })
          });

          alert("New verification code sent.");
        }}
        style={{
          ...outlineButton,
          width: "100%",
          marginTop: "15px"
        }}
      >
        RESEND CODE
      </button>
    </div>
  </section>
)}
    {/* ADMIN LOGIN */}
{page === "adminLogin" && (
  <section style={centerPage}>
    <div style={formCard}>
      <p style={goldSmallText}>ADMIN ACCESS</p>

      <h2 style={sectionHeading}>Admin Login</h2>

      <input
        placeholder="Admin Password"
        type="password"
        value={loginPassword}
        onChange={(e) => setLoginPassword(e.target.value)}
        style={inputStyle}
      />

      <button
        onClick={async () => {
const response = await fetch("/api/admin-login", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    password: loginPassword
  })
});

const result = await response.json();

if (result.success) {
  localStorage.removeItem("legacyStudent");
  localStorage.setItem("legacyAdmin", "true");
loadAdminBookings();
loadAdminWaitlist();
setPage("adminDashboard");
} else {
  alert("Incorrect admin password.");
}
        }}
        style={{
          ...goldButtonLarge,
          width: "100%",
          marginTop: "10px"
        }}
      >
        LOGIN
      </button>
    </div>
  </section>
)}
{/* CHOOSE CLASS */}
{page === "chooseClass" && isLoggedIn && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "950px" }}>
      <h2 style={sectionHeading}>Schedule</h2>
<div style={dashboardBox}>
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      marginBottom: "8px"
    }}
  >
  <p style={{ ...goldSmallText, margin: 0 }}>STUDENT DASHBOARD</p>
  <button
  disabled={studentRefreshing}
  onClick={async () => {
    setStudentRefreshing(true);

    const studentData = JSON.parse(
      localStorage.getItem("legacyStudent")
    );

    await Promise.all([
      loadStudentBookings(studentData?.email),
      loadStudentWaitlist(studentData?.email)
    ]);

    const { data: freshStudent, error } = await supabase
      .from("students")
      .select("credits, package_expiry, package_type")
      .eq("email", studentData?.email)
      .single();

    if (error) {
      console.log("Student refresh error:", error);
    } else {
      await syncPackageOnRead(studentData?.email, freshStudent);
    }

    setTimeout(() => {
      setStudentRefreshing(false);
    }, 700);
  }}
  style={{
    width: "58px",
    height: "58px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: studentRefreshing
      ? "linear-gradient(180deg, #f6c9cf 0%, #e9a3ad 100%)"
      : "linear-gradient(180deg, #f9d3d8 0%, #efa7b2 100%)",
    border: "none",
    borderRadius: "16px",
    padding: "0",
    cursor: studentRefreshing ? "default" : "pointer",
    boxShadow: studentRefreshing
      ? "0 1px 3px rgba(0,0,0,0.18)"
      : "0 2px 4px rgba(0,0,0,0.16), 0 8px 20px rgba(233,163,173,0.45)",
    transition: "all 0.25s ease",
    transform: studentRefreshing ? "scale(0.96)" : "scale(1)"
  }}
  aria-label={studentRefreshing ? "Refreshed" : "Refresh dashboard"}
  title={studentRefreshing ? "Refreshed" : "Refresh"}
>
  <svg
    width="30"
    height="30"
    viewBox="0 0 24 24"
    fill="none"
    style={{
      transition: "transform 0.5s ease",
      transform: studentRefreshing ? "rotate(-180deg)" : "rotate(0deg)"
    }}
  >
    <path
      d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M20.9 3.2v5.1h-5.1"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
</button>
  </div>

<h3 style={{ color: "#000000", fontSize: "30px", margin: "10px 0" }}>
  {packageType === "unlimited"
    ? "Unlimited Pass"
    : `Credits Remaining: ${credits}`}
</h3>

{packageType === "unlimited" && (
  <p style={{ color: "#000000" }}>
    Book as many classes as you like until your pass expires.
  </p>
)}
  {packageExpiry && (
  <>
    <p
      style={{
        color: "#c8a96b",
        marginTop: "8px"
      }}
    >
      Package Expires:
      {" "}
      {new Date(packageExpiry).toLocaleDateString()}
    </p>

    <p style={{ color: "#000000" }}>
      {(() => {
        const daysLeft = Math.max(
          0,
          Math.round(
            (new Date(packageExpiry).setHours(23, 59, 59, 999) -
              new Date().setHours(0, 0, 0, 0)) /
              (1000 * 60 * 60 * 24)
          )
        );

        return daysLeft === 0
          ? "Expires today"
          : `${daysLeft} days remaining`;
      })()}
    </p>
  </>
)}

  {packageType !== "unlimited" && (
    <p style={{ color: "#000000" }}>Use 1 credit per class booking</p>
  )}

    {studentPractice.length > 0 && (
      <div style={{ marginTop: "20px" }}>
        <p style={goldSmallText}>MY PRACTICE SLOTS</p>

        {studentPractice.map((b) => (
          <div
            key={b.id}
            style={{
              borderTop: "1px solid rgba(255,255,255,0.3)",
              paddingTop: "10px",
              marginTop: "10px"
            }}
          >
            <p style={{ color: "#000000", margin: 0 }}>
              Studio Practice · {b.practice_slot}
            </p>
            <p style={{ color: "#000000", margin: "4px 0 0" }}>
              {new Date(b.practice_date).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric"
              })}
            </p>
          </div>
        ))}
      </div>
    )}

    {studentPrivate.length > 0 && (
      <div style={{ marginTop: "20px" }}>
        <p style={goldSmallText}>MY PRIVATE CLASSES</p>

        {studentPrivate.map((b) => (
          <div
            key={b.id}
            style={{
              borderTop: "1px solid rgba(255,255,255,0.3)",
              paddingTop: "10px",
              marginTop: "10px"
            }}
          >
            <p style={{ color: "#000000", margin: 0 }}>
              Private Class · {b.private_slot}
            </p>
            <p style={{ color: "#000000", margin: "4px 0 0" }}>
              {new Date(`${b.private_date}T00:00:00`).toLocaleDateString(
                "en-US",
                { weekday: "long", month: "long", day: "numeric" }
              )}
            </p>
          </div>
        ))}
      </div>
    )}

    <div style={{ marginTop: "24px" }}>
      <p style={goldSmallText}>UPCOMING CLASSES</p>

      {studentBookings.length === 0 ? (
        <p style={{ color: "#000000" }}>No classes booked yet.</p>
      ) : (
        studentBookings.map((booking) => (
          <div key={booking.id} style={{
            borderTop: "1px solid rgba(255,255,255,0.3)",
            paddingTop: "12px",
            marginTop: "12px"
          }}>
            <p style={{ color: "#000000", margin: 0 }}>{booking.Class_name}</p>
            <p style={{ color: "#000000", margin: "6px 0 0" }}>
              {booking.Booking_date} · {classTimes[booking.Class_name] || "6:00 PM"}
            </p>
            {new Date(booking.Booking_date) < new Date() && (
  <a
    href="https://g.page/r/CW_TupV6xyxtEAI/review"
    target="_blank"
    rel="noopener noreferrer"
    style={{
      color: "#c8a96b",
      textDecoration: "none",
      fontWeight: "bold",
      display: "inline-block",
      marginTop: "8px"
    }}
  >
    ⭐ Leave a Review
  </a>
)}
          </div>
        ))
      )}
    </div>

  {studentWaitlist.length > 0 && (
    <div style={{ marginTop: "20px" }}>
      <p style={goldSmallText}>WAITLIST</p>

      {studentWaitlist.map((item) => (
        <div key={item.id} style={{
          borderTop: "1px solid rgba(255,255,255,0.3)",
          paddingTop: "12px",
          marginTop: "12px"
        }}>
          <p style={{ color: "#000000", margin: 0 }}>{item.Class_name}</p>
          <p style={{ color: "#000000", margin: "6px 0 0" }}>
            {item.Booking_date} · Waitlisted
          </p>
        </div>
      ))}
    </div>
  )}
</div>
      <div style={calendarBox}>
        <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  }}
>
          {calendarMonthOffset > 0 && (
  <button
    aria-label="Previous month"
    onClick={async () => {
      setSelectedDate(null);
      setCalendarMonthOffset(calendarMonthOffset - 1);
    }}
    style={{
  width: "46px",
  height: "46px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "transparent",
  color: "#050505",
  border: "2px solid #050505",
  borderRadius: "50%",
  padding: "0",
  cursor: "pointer"
}}
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M15 5L8 12l7 7" stroke="#050505" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </button>
)}
  <h3 style={{ color: "#c8a96b", textAlign: "center" }}>
    {currentMonthName} {currentYear}
  </h3>

  <button
    aria-label="Next month"
    disabled={calendarMonthOffset >= maxCalendarOffset}
    onClick={async () => {
      setSelectedDate(null);
      setCalendarMonthOffset(calendarMonthOffset + 1);
    }}
    style={{
  width: "46px",
  height: "46px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "transparent",
  color: "#050505",
  border: "2px solid #050505",
  borderRadius: "50%",
  padding: "0",
  cursor: "pointer"
}}
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M9 5l7 7-7 7" stroke="#050505" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </button>
</div>

        <div style={calendarGrid}>
          {["M", "T", "W", "T", "F", "S", "S"].map((d) => (
            <strong
  key={d}
  style={{ color: "#000000" }}
>
  {d}
</strong>
          ))}

          {[
  ...Array(adjustedFirstDay).fill(null),
  ...Array(daysInCurrentMonth)
].map((_, i) => {

if (i < adjustedFirstDay) {
  return <div key={`empty-${i}`}></div>;
}

const day = i - adjustedFirstDay + 1;


const todayDate = new Date().getDate();

const actualDate = new Date(
  currentYear,
  displayedDate.getMonth(),
  day
);

const isSunday = actualDate.getDay() === 0;

const isCurrentDisplayedMonth =
  calendarMonthOffset === 0;

const disabledDays =
  (isCurrentDisplayedMonth && day < todayDate) || isSunday;

return (
  <button
    disabled={disabledDays}
                key={day}
                onClick={() => setSelectedDate(day)}
               style={{
  ...dateButton,
  background: disabledDays
    ? "rgba(0,0,0,0.08)"
    : selectedDate === day
    ? "#c8a96b"
    : "rgba(255,255,255,0.45)",

  color: disabledDays ? "#999" : "#050505",
  cursor: disabledDays ? "not-allowed" : "pointer",
  opacity: disabledDays ? 0.45 : 1
}}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <>
          <h3 style={{ color: "#000000", marginTop: "35px" }}>
            Available classes for {currentMonthName} {selectedDate}
          </h3>

          <div style={packageGrid}>
            {(() => {
  const actualSelectedDate = new Date(
  currentYear,
  displayedDate.getMonth(),
  selectedDate
);

const weekday = actualSelectedDate.getDay();

const classes = {
  1: [["6:00 PM 1hr", "Pole Fitness", "/marypole2.jpg"]],
  2: [["6:00 PM 1hr", "Aerial Silks", "/silks2.jpg"]],
  3: [["6:00 PM 1hr", "Spinny Pole", "/zenspinny2.jpg"]],
  4: [["6:00 PM 1hr", "Intro to Pole", "/aceintro3.jpg"]],
  5: [["6:00 PM 1hr", "Aerial Hoop", "/ivyhoop2.jpg"]],
  6: [["6:00 PM 1hr", "Aerial Hammock", "/hammock.png"]],
  0: []
};
const selectedDateISO =
  `${currentYear}-` +
  `${String(displayedDate.getMonth() + 1).padStart(2, "0")}-` +
  `${String(selectedDate).padStart(2, "0")}`;

const matchingSpecialClasses = specialClasses
  .filter((specialClass) => specialClass.class_date === selectedDateISO)
  .map((specialClass) => {
    const [hour, minute] = specialClass.start_time.split(":");

    const displayTime = new Date(
      2000,
      0,
      1,
      Number(hour),
      Number(minute)
    ).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit"
    });

    return [
      `${displayTime} 1hr`,
      specialClass.class_name,
      specialClass.image_url || "/ace-pole.jpg",
      Number(specialClass.capacity) || 5,
      specialClass.description || "",
      specialClass.instructor || "London",
      true
    ];
  });
  if (calendarMonthOffset > maxCalendarOffset) {
  return [];
}

return [
  ...(classes[weekday] || []),
  ...matchingSpecialClasses
];
})().map((item) => (
              <button
                key={`${item[0]}-${item[1]}`}
                style={packageCard}
                onClick={async () => {
const bookingDate = `${currentMonthName}-${selectedDate}`;

const studentData =
  JSON.parse(localStorage.getItem("legacyStudent")) || student;

const classHour = item[0].includes("3:00 PM") ? 15 : 18;

const selectedClassDate = new Date(
  currentYear,
  displayedDate.getMonth(),
  selectedDate,
  classHour,
  0,
  0
);

const bookingKey =
  `${bookingDate}-${item[1]}`;

// CLASS BLOCK FIRST. A block is a studio decision, so it must refuse the
// tap whether or not the student has credits or an active package. This
// used to sit below the eligibility guard, so a student with no credits
// was redirected to Packages before the block was ever checked.
//
// maybeSingle() also errored (and silently returned null) whenever a
// date/class pair had more than one block row, so the block was skipped.
// Fetch a list and test whether it is empty instead.
const { data: blockedRows, error: blockError } = await supabase
  .from("class_blocks")
  .select("*")
  .eq("booking_date", bookingDate)
  .eq("class_name", item[1])
  .limit(1);

if (blockError) {
  console.log("class_blocks lookup failed:", blockError);
}

const blockedClass = (blockedRows || [])[0];

if (blockedClass) {
  alert(
    `This class is unavailable.\n\nReason: ${
      blockedClass.reason || "Blocked by the studio."
    }`
  );
  return;
}

// Then the schedule check, then eligibility. The class date goes into the
// guard so a package that lapses before the class cannot book it.
const now = new Date();

if (selectedClassDate <= now) {
  alert(
    "Booking is closed."
  );
  return;
}

// Expired / missing packages must stop here, BEFORE any waitlist insert
// or email goes out.
if (await guardBookingEligibility(studentData.email, selectedClassDate)) {
  return;
}
const currentBooked =
  bookedSlots[bookingKey] || 0;

const maxSlots = Number(item[3]) || 10;

if (currentBooked >= maxSlots) {
  const studentData =
    JSON.parse(localStorage.getItem("legacyStudent")) || student;

  const { data: existingWaitlist } = await supabase
    .from("Waitlist")
    .select("*")
    .eq("Student_email", studentData.email)
    .eq("Class_name", item[1])
    .eq("Booking_date", bookingDate)
    .maybeSingle();

if (existingWaitlist) {
  const newWaitlistItem = {
  id: Date.now(),
  Student_name: studentData.fullName,
  Student_email: studentData.email,
  Class_name: item[1],
  Booking_date: bookingDate
};

setStudentWaitlist((prev) => [...prev, newWaitlistItem]);

await loadStudentWaitlist(studentData.email);

alert("This class is full. You have been added to the waitlist.");
return;
}

  const { error } = await supabase
    .from("Waitlist")
    .insert([
      {
        Student_name: studentData.fullName,
        Student_email: studentData.email,
        Class_name: item[1],
        Booking_date: bookingDate
      }
    ]);

  if (error) {
    console.log(error);
    alert("Could not join waitlist. Please try again.");
    return;
  }

await loadStudentWaitlist(studentData.email);

    await fetch("/api/send-email", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    type: "waitlist",
    studentName: studentData.fullName,
    studentEmail: studentData.email,
    className: item[1],
    expiry: bookingDate
  })
});
alert("This class is full. You have been added to the waitlist.");
return;
}
const { data: existingBooking } = await supabase
  .from("Bookings")
  .select("*")
  .eq("Student_email", studentData.email)
  .eq("Class_name", item[1])
  .eq("Booking_date", bookingDate)
  .maybeSingle();

if (existingBooking) {
  alert("You have already booked this class.");
  return;
}
const confirmed = window.confirm(
  `Confirm Booking\n\n` +
  `Class: ${item[1]}\n` +
  `Date: ${bookingDate}\n` +
  `Time: ${item[0]}\n\n` +
  `1 credit will be deducted.\n\n` +
  `Do you wish to continue?`
);

if (!confirmed) {
  return;
}

const { error } = await supabase
  .from("Bookings")
  .insert([
  {
    Student_name: studentData.fullName,
    Student_email: studentData.email,
    Class_name: item[1],
    Booking_date: bookingDate,
    Booking_time: item[0],
    Slots: 1
  }
]);
if (error) {
  console.log(error);
  alert("Booking failed. Please try again.");
  return;
}

await fetch("/api/send-email", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    studentName: studentData.fullName,
    studentEmail: studentData.email,
    packageName: "Class Booking",
    className: item[1],
    amount: "Booked",
    credits: "1 credit used",
    expiry: `${bookingDate}, 2026 at ${item[0]}`
  })
});

// Unlimited passes don't spend credits — the 7-day expiry is the limit.
// Read the type fresh from the DB so a stale state value can't turn an
// unlimited pass into a credit one mid-booking.
const { data: typeRow } = await supabase
  .from("students")
  .select("package_type")
  .eq("email", studentData.email)
  .single();

const isUnlimitedPass = typeRow?.package_type === "unlimited";

const newCredits = isUnlimitedPass
  ? Number(credits) || 0
  : (Number(credits) || 0) - 1;

setCredits(newCredits);

const updateData = {
  credits: newCredits
};

if (!isUnlimitedPass && newCredits <= 0) {
  updateData.package_expiry = null;
  updateData.package_type = null;
  setPackageExpiry(null);
  setPackageType(null);
}
const { error: creditUpdateError } = await supabase
  .from("students")
  .update(updateData)
  .eq("email", studentData.email);

if (creditUpdateError) {
  console.log("Credit update error:", creditUpdateError);
}
setCredits(newCredits);
const { data: refreshedStudent } = await supabase
  .from("students")
  .select("credits, package_expiry, package_type")
  .eq("email", studentData.email)
  .single();

if (refreshedStudent) {
  await syncPackageOnRead(studentData.email, refreshedStudent);
}

loadBookings();
loadStudentBookings();
loadStudentWaitlist();
loadAdminWaitlist();

setLastBookedClass(item[1]);
setPage("bookingConfirmed");

}}
              >
<img
  src={item[2]}
  style={{
    width: "100%",
    height: "400px",
    objectFit: "contain",
    borderRadius: "18px",
    marginBottom: "18px",
    backgroundColor: "transparent"
  }}
/>
                {item[6] === true && (
  <div
    style={{
      display: "inline-block",
      background:
        "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
      color: "#111",
      padding: "7px 14px",
      borderRadius: "999px",
      fontSize: "11px",
      fontWeight: "bold",
      letterSpacing: "2px",
      marginBottom: "18px",
      boxShadow: "0 4px 12px rgba(200,169,107,0.25)"
    }}
  >
    ✨ SPECIAL EVENT
  </div>
)}

<p
  style={{
    ...goldSmallText,
    marginBottom: "8px"
  }}
>
  {item[0].replace(" 1hr", " • 1 HR")}
</p>

<h3
  style={{
    ...packagePrice,
    fontSize: item[6] === true ? "32px" : packagePrice.fontSize,
    marginBottom: "12px"
  }}
>
  {item[1]}
</h3>

{item[6] === true ? (
  <>
    {item[4] && (
      <p
        style={{
          color: "#000000",
          fontSize: "15px",
          lineHeight: "1.7",
          margin: "12px 0 18px"
        }}
      >
        {item[4]}
      </p>
    )}

    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "10px",
        marginBottom: "16px"
      }}
    >
      <span
        style={{
          border: "1px solid rgba(255,255,255,0.45)",
          borderRadius: "999px",
          padding: "7px 12px",
          color: "#c8a96b",
          fontSize: "12px",
          fontWeight: "bold"
        }}
      >
        👤 {item[5] || "Legacy Instructor"}
      </span>

    </div>
  </>
) : (
  <>
    <p
      style={{
        color: "#000000",
        lineHeight: "1.6"
      }}
    >
      {{
        "Pole Fitness":
          "Build strength, confidence and body control. Wear short shorts. Tap to book this class.",
        "Spinny Pole":
          "Master spinning pole techniques and combinations. Wear short shorts. Tap to book this class.",
        "Intro to Pole":
          "Perfect starting point for complete beginners. Wear short shorts. Tap to book this class.",
        "Aerial Silks":
          "Build strength, flexibility and confidence with climbs, wraps and graceful aerial poses. Wear fitted leggings and a fitted top. Tap to book this class.",
      "Aerial Hammock":
  "Flow, stretch and unwind in a soft aerial hammock. Learn gentle poses, inversions and deep stretches with full support. Wear leggings and a fitted top that covers the back of your knees. Tap to book this class.",
      "Aerial Hoop":
  "Build strength, confidence and aerial skills while learning spins, hangs and beautiful hoop poses. Suitable for beginners. Wear leggings and a fitted top. Tap to book this class."
      }[item[1]]}
    </p>

    <p
      style={{
        color: "#c8a96b",
        fontSize: "13px",
        letterSpacing: "2px"
      }}
    >
      Instructor: London
    </p>
  </>
)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  </section>
)}
{/* ADMIN DASHBOARD */}
{page === "adminDashboard" &&
  localStorage.getItem("legacyAdmin") === "true" && (
    <section style={centerPage}>
      <div style={{ ...formCard, maxWidth: "1100px" }}>
<div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px"
  }}
>
  <div>
    <p style={goldSmallText}>ADMIN DASHBOARD</p>
    <h2 style={sectionHeading}>Upcoming Class Bookings</h2>
    <div
  style={{
    border: "1px solid rgba(255,255,255,0.35)",
    borderRadius: "12px",
    padding: "12px 20px",
    marginTop: "15px",
    display: "inline-block"
  }}
>
  <div style={{ color: "#a8556a", fontSize: "12px", fontWeight: "bold" }}>
    TOTAL STUDENTS
  </div>
  <div style={{ color: "#000000", fontSize: "28px", fontWeight: "bold" }}>
    {totalStudents}
  </div>
</div>
  </div>
<button
  onClick={async () => {
    setRefreshing(true);

    await Promise.all([
      loadAdminBookings(),
      loadAdminWaitlist(),
      loadTotalStudents()
    ]);

    setTimeout(() => setRefreshing(false), 700);
  }}
  style={{
    width: "58px",
    height: "58px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: refreshing
      ? "linear-gradient(180deg, #f6c9cf 0%, #e9a3ad 100%)"
      : "linear-gradient(180deg, #f9d3d8 0%, #efa7b2 100%)",
    border: "none",
    borderRadius: "16px",
    padding: "0",
    cursor: refreshing ? "default" : "pointer",
    boxShadow: refreshing
      ? "0 1px 3px rgba(0,0,0,0.18)"
      : "0 2px 4px rgba(0,0,0,0.16), 0 8px 20px rgba(233,163,173,0.45)",
    transition: "all 0.25s ease",
    transform: refreshing ? "scale(0.96)" : "scale(1)"
  }}
  aria-label={refreshing ? "Refreshed" : "Refresh data"}
  title={refreshing ? "Refreshed" : "Refresh"}
>
  <svg
    width="30"
    height="30"
    viewBox="0 0 24 24"
    fill="none"
    style={{
      transition: "transform 0.5s ease",
      transform: refreshing ? "rotate(-180deg)" : "rotate(0deg)"
    }}
  >
    <path
      d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M20.9 3.2v5.1h-5.1"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
</button>
</div>
        

  {/* ── ADMIN: grouped by date ───────────────────────────────────── */}
  {(() => {
    // One entry per date, so a day's classes, waitlist and practice
    // sit together under a single heading.
    const byDate = {};

    const ensure = (key) => {
      if (!byDate[key]) {
        byDate[key] = { classes: {}, waitlist: [], practice: {}, private: {} };
      }
      return byDate[key];
    };

    adminBookings.forEach((b) => {
      const day = ensure(b.Booking_date);
      const classKey = `${b.Class_name}|${classTimes[b.Class_name] || "6:00 PM"}`;
      if (!day.classes[classKey]) day.classes[classKey] = [];
      day.classes[classKey].push(b);
    });

    adminWaitlist.forEach((w) => {
      if (!w.Booking_date) return;
      ensure(w.Booking_date).waitlist.push(w);
    });

    // Practice stores a real date; classes and waitlist store
    // "November-9". Normalise to the SAME key shape, or the two never
    // merge and the sort breaks (Number(undefined) is NaN).
    // Today at local midnight — anything before this is in the past.
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    practiceBookings.forEach((p) => {
      const d = new Date(`${p.practice_date}T00:00:00`);

      // Past sessions drop out of the admin view entirely.
      if (Number.isNaN(d.getTime()) || d < todayStart) return;

      const monthName = d.toLocaleDateString("en-US", { month: "long" });
      const label = `${monthName}-${d.getDate()}`;

      const day = ensure(label);
      const slotKey = p.practice_slot;
      if (!day.practice[slotKey]) day.practice[slotKey] = [];
      day.practice[slotKey].push(p);
    });

    // Private Class uses the same real-date column shape as practice, so
    // it normalises to the same key and lands in the same date block.
    privateBookings.forEach((p) => {
      const d = new Date(`${p.private_date}T00:00:00`);

      // Past sessions drop out of the admin view entirely.
      if (Number.isNaN(d.getTime()) || d < todayStart) return;

      const monthName = d.toLocaleDateString("en-US", { month: "long" });
      const label = `${monthName}-${d.getDate()}`;

      const day = ensure(label);
      const slotKey = p.private_slot;
      if (!day.private[slotKey]) day.private[slotKey] = [];
      day.private[slotKey].push(p);
    });

    const monthOrder = {
      January: 1, February: 2, March: 3, April: 4, May: 5, June: 6,
      July: 7, August: 8, September: 9, October: 10, November: 11,
      December: 12
    };

    const parseKey = (key) => {
      const [monthName, dayPart] = String(key).split("-");
      return {
        month: monthOrder[monthName] ?? 13,
        day: Number(dayPart) || 0
      };
    };

    const dates = Object.keys(byDate).sort((a, b) => {
      const ak = parseKey(a);
      const bk = parseKey(b);
      if (ak.month !== bk.month) return ak.month - bk.month;
      return ak.day - bk.day;
    });

    if (dates.length === 0) {
      return <p style={{ color: "#000000" }}>No active bookings.</p>;
    }

    return dates.map((dateKey) => {
      const day = byDate[dateKey];
      const classEntries = Object.entries(day.classes);
      const practiceSlots = Object.entries(day.practice);
      const privateSlots = Object.entries(day.private);

      return (
        <div
          key={dateKey}
          style={{
            borderTop: "2px solid rgba(140,61,82,0.35)",
            paddingTop: "26px",
            marginTop: "34px"
          }}
        >
          {/* DATE */}
          <h3
            style={{
              color: "#8c3d52",
              fontSize: "26px",
              fontWeight: "700",
              letterSpacing: "1px",
              margin: "0 0 20px"
            }}
          >
            {dateKey}
          </h3>

          {/* CLASSES */}
          {classEntries.map(([classKey, rows]) => {
            const [className, classTime] = classKey.split("|");

            return (
              <div
                key={classKey}
                style={{
                  borderLeft: "4px solid #f2aab8",
                  paddingLeft: "14px",
                  marginBottom: "26px"
                }}
              >
                <p
                  style={{
                    color: "#8c3d52",
                    fontSize: "13px",
                    fontWeight: "bold",
                    letterSpacing: "3px",
                    textTransform: "uppercase",
                    margin: 0
                  }}
                >
                  {className}
                </p>
                <p style={{ color: "#000000", margin: "4px 0 0" }}>
                  {classTime}
                </p>
                <p
                  style={{
                    color: "#a8556a",
                    fontWeight: "600",
                    margin: "8px 0 10px"
                  }}
                >
                  Slots Filled: {rows.length}/10
                </p>

                {rows.map((student, i) => (
                  <div key={student.id} style={{ marginBottom: "10px" }}>
                    <p style={{ color: "#000000", margin: 0 }}>
                      {i + 1}. {student.Student_name}
                    </p>
                    <p style={{ color: "#555555", margin: "3px 0 0 18px" }}>
                      {student.Student_email}
                    </p>
                  </div>
                ))}
              </div>
            );
          })}

          {/* WAITLIST — only when this date has any */}
          {day.waitlist.length > 0 && (
            <div
              style={{
                borderLeft: "4px solid #c9738a",
                paddingLeft: "14px",
                marginBottom: "26px"
              }}
            >
              <p
                style={{
                  color: "#8c3d52",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "3px",
                  textTransform: "uppercase",
                  margin: 0
                }}
              >
                Waitlist
              </p>
              <p
                style={{
                  color: "#a8556a",
                  fontWeight: "600",
                  margin: "8px 0 10px"
                }}
              >
                Waiting: {day.waitlist.length}
              </p>

              {day.waitlist.map((student, i) => (
                <div key={student.id} style={{ marginBottom: "10px" }}>
                  <p style={{ color: "#000000", margin: 0 }}>
                    {i + 1}. {student.Student_name}
                  </p>
                  <p style={{ color: "#555555", margin: "3px 0 0 18px" }}>
                    {student.Student_email}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* SELF PRACTICE — only when this date has any */}
          {practiceSlots.length > 0 && (
            <div
              style={{
                borderLeft: "4px solid #6b7a8f",
                paddingLeft: "14px",
                marginBottom: "26px"
              }}
            >
              <p
                style={{
                  color: "#4a5a6b",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "3px",
                  textTransform: "uppercase",
                  margin: 0
                }}
              >
                Self Practice
              </p>

              {practiceSlots.map(([slot, rows]) => (
                <div key={slot} style={{ marginTop: "10px" }}>
                  <p style={{ color: "#000000", fontWeight: "600", margin: 0 }}>
                    {slot}
                  </p>
                  <p
                    style={{
                      color: "#4a5a6b",
                      fontWeight: "600",
                      margin: "4px 0 10px"
                    }}
                  >
                    Slots Filled: {rows.length}/{PRACTICE_CAPACITY}
                    {rows.length >= PRACTICE_CAPACITY ? " · FULL" : ""}
                  </p>

                  {rows.map((student, i) => (
                    <div key={student.id} style={{ marginBottom: "10px" }}>
                      <p style={{ color: "#000000", margin: 0 }}>
                        {i + 1}. {student.student_name}
                      </p>
                      <p style={{ color: "#555555", margin: "3px 0 0 18px" }}>
                        {student.student_email}
                      </p>
                      {student.apparatus && (
                        <p
                          style={{
                            color: "#8c3d52",
                            margin: "3px 0 0 18px",
                            fontWeight: "600"
                          }}
                        >
                          Apparatus: {student.apparatus}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {/* PRIVATE CLASS — only when this date has any */}
          {privateSlots.length > 0 && (
            <div
              style={{
                borderLeft: "4px solid #6F8E88",
                paddingLeft: "14px",
                marginBottom: "26px"
              }}
            >
              <p
                style={{
                  color: "#6F8E88",
                  fontSize: "13px",
                  fontWeight: "bold",
                  letterSpacing: "3px",
                  textTransform: "uppercase",
                  margin: 0
                }}
              >
                Private Class
              </p>

              {privateSlots.map(([slot, rows]) => (
                <div key={slot} style={{ marginTop: "10px" }}>
                  <p style={{ color: "#000000", fontWeight: "600", margin: 0 }}>
                    {slot}
                  </p>
                  <p
                    style={{
                      color: "#6F8E88",
                      fontWeight: "600",
                      margin: "4px 0 10px"
                    }}
                  >
                    Slots Filled: {rows.length}/{PRIVATE_CAPACITY}
                    {rows.length >= PRIVATE_CAPACITY ? " · FULL" : ""}
                  </p>

                  {rows.map((student, i) => (
                    <div key={student.id} style={{ marginBottom: "10px" }}>
                      <p style={{ color: "#000000", margin: 0 }}>
                        {i + 1}. {student.student_name}
                      </p>
                      <p style={{ color: "#555555", margin: "3px 0 0 18px" }}>
                        {student.student_email}
                      </p>
                      {student.apparatus && (
                        <p
                          style={{
                            color: "#8c3d52",
                            margin: "3px 0 0 18px",
                            fontWeight: "600"
                          }}
                        >
                          Apparatus: {student.apparatus}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    });
  })()}
    </div>
  </section>
)}
    {/* CLASSES */}
{page === "classes" && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "1200px" }}>
      <p style={goldSmallText}>CLASS SCHEDULE</p>

      <h2 style={{ ...sectionHeading, fontSize: "60px", marginBottom: "10px" }}>
        Weekly Classes
      </h2>

      <p style={{ color: "#c8a96b", fontSize: "18px", marginBottom: "40px" }}>
        Explore our beginner-friendly pole and floor classes.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "26px"
        }}
      >
        {[
  [
    "Monday",
    "6:00 PM",
    "Pole Fitness",
    "Build strength, confidence and fitness while learning beginner-friendly pole techniques.",
    "/marypole2.jpg"
  ],

  [
  "Tuesday",
  "6:00 PM",
  "Aerial Silks",
  "Develop strength, flexibility and confidence while learning beautiful aerial silks techniques. Perfect for beginners and intermediate students.",
  "/silks2.jpg"
],
    [
    "Wednesday",
    "6:00 PM",
    "Spinny Pole",
    "Master spinning pole techniques, control, momentum and beautiful aerial shapes.",
    "/zenspinny2.jpg"
  ],
[
  "Thursday",
  "6:00 PM",
  "Intro to Pole",
  "Perfect for complete beginners. Learn foundational grips, spins and pole safety.",
  "/aceintro3.jpg"
],
[
  "Friday",
  "6:00 PM",
  "Aerial Hoop",
  "Build strength, balance and confidence while learning beginner-friendly spins, hangs and beautiful aerial hoop poses. Wear fitted leggings and a fitted top.",
  "/ivyhoop2.jpg"
  ],
[
  "Saturday",
  "6:00 PM",
  "Aerial Hammock",
  "Flow, stretch and unwind in a soft aerial hammock. Learn gentle poses, inversions and deep stretches with full support. Wear leggings and a fitted top.",
  "/hammock.png"
  ]
].map((cls) => (
          <div
            key={`${cls[0]}-${cls[1]}-${cls[2]}`}
            style={{
              ...packageCard,
              padding: "0",
              overflow: "hidden",
              background: "rgba(255,255,255,0.3)",
              backdropFilter: "blur(16px) saturate(150%)",
              WebkitBackdropFilter: "blur(16px) saturate(150%)",
              border: "1px solid rgba(255,255,255,0.5)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)"
            }}
          >
            <div
              style={{
                width: "100%",
                background: "transparent",
                display: "block",
                overflow: "hidden"
              }}
            >
              <img
                src={cls[4]}
                alt={cls[2]}
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block"
                }}
              />
            </div>

            <div style={{ padding: "26px" }}>
              <p style={goldSmallText}>{cls[0]}</p>

              <h3 style={{ color: "#000000", fontSize: "26px", margin: "10px 0" }}>
                {cls[2]}
              </h3>

<p style={{ color: "#c8a96b", fontWeight: "bold" }}>
  {cls[1]}
</p>

<p
  style={{
    color: "#000000",
    fontSize: "14px",
    lineHeight: "1.6",
    marginTop: "12px",
    minHeight: "70px"
  }}
>
  {cls[3]}
</p>

              <button
                onClick={() => setPage("login")}
                style={{ ...goldButton, width: "100%", marginTop: "18px" }}
              >
                BOOK NOW
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
)}
    {/* PRICING */}
{page === "pricing" && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "1200px" }}>
      <p style={goldSmallText}>PRICING</p>

      <h2 style={{ ...sectionHeading, fontSize: "60px", marginBottom: "10px" }}>
        Packages & Pricing
      </h2>

      <p style={{ color: "#c8a96b", fontSize: "18px", marginBottom: "40px" }}>
        Choose the package that best suits your pole journey.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "24px" }}>
        {[
          ["Single Pass", "₱870", "1 class credit · Valid for 7 days", "Perfect for trying your first class."],
          ["1 Week Unlimited", "₱2,600", "Unlimited classes for 7 days", "Best value. Attend as many classes as you like for one week.", "MOST POPULAR"],
          ["Self Practice", "₱550", "1 practice hour", "For existing students only."],
          ["Private Class", "₱2,500", "One on one coaching.", "Best for achieving your dream tricks."],
        ].map((pkg) => (
          <div
            key={pkg[0]}
            style={{
              ...packageCard,
              minHeight: "330px",
              padding: "34px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              background: "rgba(255,255,255,0.3)",
              backdropFilter: "blur(16px) saturate(150%)",
              WebkitBackdropFilter: "blur(16px) saturate(150%)",
              border: pkg[4]
                ? "2px solid #c8a96b"
                : "1px solid rgba(200,169,107,0.35)",
              boxShadow: pkg[4]
                ? "0 20px 55px rgba(200,169,107,0.25)"
                : "0 15px 40px rgba(0,0,0,0.4)"
            }}
          >
            <div>
              {pkg[4] && (
                <div
                  style={{
                    background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
                    color: "#000",
                    padding: "7px 14px",
                    borderRadius: "999px",
                    display: "inline-block",
                    fontWeight: "bold",
                    marginBottom: "18px",
                    fontSize: "11px",
                    letterSpacing: "2px"
                  }}
                >
                  {pkg[4]}
                </div>
              )}

              <h3 style={{ color: "#000000", fontSize: "24px", marginBottom: "15px" }}>
                {pkg[0]}
              </h3>

              <p style={{ fontSize: "46px", fontWeight: "700", color: "#c8a96b", margin: "10px 0" }}>
                {pkg[1]}
              </p>

              <p style={{ color: "#000000", fontWeight: "bold", marginBottom: "10px" }}>
                {pkg[2]}
              </p>

              <p style={{ color: "#000000", lineHeight: "1.6" }}>
                {pkg[3]}
              </p>
            </div>

            <button
              onClick={() => setPage("login")}
              style={{ ...goldButton, width: "100%", marginTop: "25px" }}
            >
              BOOK NOW
            </button>
          </div>
        ))}
      </div>
    </div>
  </section>
)}
    {/* GALLERY */}
{page === "gallery" && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "1200px" }}>
      <p style={goldSmallText}>LEGACY GALLERY</p>

      <h2 style={sectionHeading}>Studio Gallery</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "20px"
        }}
      >
        {[
          "/1.jpeg",
          "/2.jpeg",
          "/3.jpeg",
          "/4.jpeg",
          "/5.jpeg",
          "/6.jpeg",
          "/7.jpeg",
          "/8.jpeg",
        "/9.jpeg",
        "/10.jpeg",
        "/11.jpeg",
        "/12.jpeg",
        "/13.jpeg",
        "/14.jpeg",
          "/15.jpeg"
        ].map((img) => (
          <img
            key={img}
            src={img}
            style={{
              width: "100%",
              height: "350px",
              objectFit: "cover",
              borderRadius: "20px",
              border: "1px solid rgba(255,255,255,0.35)"
            }}
          />
        ))}
      </div>
    </div>
  </section>
)}
        {/* STUDIO PRACTICE */}
{page === "practice" && isLoggedIn && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "1100px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "20px",
          flexWrap: "wrap",
          marginBottom: "10px"
        }}
      >
        <div>
          <p style={goldSmallText}>STUDIO PRACTICE</p>
          <h2 style={{ ...sectionHeading, marginBottom: "10px" }}>
            Book a Practice Slot
          </h2>
        </div>

        <button
          onClick={() => setPage("chooseClass")}
          style={{
            background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
            border: "none",
            color: "#050505",
            padding: "12px 22px",
            borderRadius: "999px",
            cursor: "pointer",
            flexShrink: 0,
            fontFamily: "Georgia, serif",
            fontWeight: "700",
            letterSpacing: "1px",
            boxShadow:
              "0 2px 4px rgba(0,0,0,0.12), 0 6px 18px rgba(242,170,184,0.4)"
          }}
        >
          BACK TO DASHBOARD
        </button>
      </div>

      {(() => {
        const window = practiceWindow();
        const today = new Date();

        // Show the month the window starts in, matching the class calendar.
        const monthDate = (window && window.start) || today;
        const year = monthDate.getFullYear();
        const month = monthDate.getMonth();

        const monthName = monthDate.toLocaleString("default", {
          month: "long"
        });

        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstWeekday = new Date(year, month, 1).getDay();
        const adjustedFirst = firstWeekday === 0 ? 6 : firstWeekday - 1;

        return (
          <div style={calendarBox}>
            <h3
              style={{
                color: "#c8a96b",
                textAlign: "center",
                marginBottom: "22px"
              }}
            >
              {monthName} {year}
            </h3>

            <div style={calendarGrid}>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <strong key={`${d}-${i}`} style={{ color: "#000000" }}>
                  {d}
                </strong>
              ))}

              {[
                ...Array(adjustedFirst).fill(null),
                ...Array(daysInMonth)
              ].map((_, i) => {
                if (i < adjustedFirst) {
                  return <div key={`empty-${i}`}></div>;
                }

                const day = i - adjustedFirst + 1;
                const thisDate = new Date(year, month, day);
                const iso = toISODate(thisDate);
                const bookable = isPracticeBookable(thisDate);
                const isSelected = practiceDate === iso;

                const mineHere = studentPractice.some(
                  (b) => b.practice_date === iso
                );

                return (
                  <button
                    key={iso}
                    disabled={!bookable}
                    onClick={() => setPracticeDate(iso)}
                    style={{
                      ...dateButton,
                      background: isSelected
                        ? "#c8a96b"
                        : mineHere
                        ? "rgba(200,169,107,0.35)"
                        : bookable
                        ? "rgba(255,255,255,0.45)"
                        : "rgba(0,0,0,0.08)",
                      color: bookable ? "#050505" : "#999",
                      cursor: bookable ? "pointer" : "not-allowed",
                      opacity: bookable ? 1 : 0.45
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {paymentPending && (
        <p style={{ color: "#a8556a", fontWeight: "600", marginTop: "20px", textAlign: "center" }}>
          Confirming your payment… this takes a few seconds.
        </p>
      )}

      {paymentUnconfirmed && (
        <p style={{ marginTop: "20px", textAlign: "center" }}>
          <span style={{ color: "#000000" }}>
            Still confirming your payment.{" "}
          </span>
          <button
            onClick={() => retryPackageRef.current && retryPackageRef.current()}
            style={{
              background: "none",
              border: "none",
              color: "#8c3d52",
              fontWeight: "700",
              textDecoration: "underline",
              cursor: "pointer",
              fontFamily: "Georgia, serif",
              fontSize: "16px",
              padding: 0
            }}
          >
            Check again
          </button>
        </p>
      )}

      {practiceDate && (
        <>
          <h3 style={{ color: "#000000", marginTop: "30px" }}>
            Practice slots for{" "}
            {new Date(`${practiceDate}T00:00:00`).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric"
            })}
          </h3>

          <select
            value={practiceSlot}
            onChange={(e) => setPracticeSlot(e.target.value)}
            style={{
              width: "100%",
              padding: "16px 46px 16px 20px",
              marginTop: "14px",
              borderRadius: "14px",
              border: "1px solid rgba(0,0,0,0.12)",
              background: "#ffffff",
              color: "#000000",
              fontSize: "16px",
              fontWeight: "500",
              boxSizing: "border-box",
              cursor: "pointer",
              appearance: "none",
              WebkitAppearance: "none",
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M6 9l6 6 6-6' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 18px center",
              backgroundSize: "20px 20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)"
            }}
          >
            <option value="">Select a time</option>

            {PRACTICE_SLOTS.map((slot) => {
              const taken = practiceCountFor(practiceDate, slot);
              const full = taken >= PRACTICE_CAPACITY;
              const alreadyMine = studentPractice.some(
                (b) =>
                  b.practice_date === practiceDate && b.practice_slot === slot
              );

              return (
                <option
                  key={slot}
                  value={slot}
                  disabled={full || alreadyMine}
                >
                  {slot}
                  {alreadyMine ? " — Booked" : full ? " — Full" : ""}
                </option>
              );
            })}
          </select>

          {practiceSlot && (
            <div style={{ marginTop: "18px" }}>
              <p style={{ color: "#000000", fontWeight: "600", margin: "0 0 8px" }}>
                Choose your apparatus
              </p>

              <select
                value={practiceApparatus}
                onChange={(e) => setPracticeApparatus(e.target.value)}
                style={{
                  width: "100%",
                  padding: "16px 46px 16px 20px",
                  borderRadius: "14px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#ffffff",
                  color: "#000000",
                  fontSize: "16px",
                  fontWeight: "500",
                  boxSizing: "border-box",
                  cursor: "pointer",
                  appearance: "none",
                  WebkitAppearance: "none",
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M6 9l6 6 6-6' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 18px center",
                  backgroundSize: "20px 20px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)"
                }}
              >
                <option value="">Select apparatus</option>
                {APPARATUS_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          )}

          {practiceSlot && practiceApparatus && (
            <button
              disabled={practiceLoading || paymentPending}
              onClick={() =>
                bookPractice(
                  practiceDate,
                  practiceSlot,
                  new Date(`${practiceDate}T00:00:00`),
                  practiceApparatus
                )
              }
              style={{
                ...goldButtonLarge,
                width: "100%",
                marginTop: "18px"
              }}
            >
              BOOK THIS TIME
            </button>
          )}
        </>
      )}

      {studentPractice.length > 0 && (
        <div style={{ marginTop: "30px" }}>
          <p style={goldSmallText}>MY PRACTICE SLOTS</p>

          {studentPractice.map((b) => (
            <div
              key={b.id}
              style={{
                borderTop: "1px solid rgba(0,0,0,0.12)",
                paddingTop: "12px",
                marginTop: "12px"
              }}
            >
              <p style={{ color: "#000000", margin: 0, fontWeight: "600" }}>
                Studio Practice · {b.practice_slot}
              </p>
              <p style={{ color: "#000000", margin: "4px 0 0" }}>
                {new Date(b.practice_date).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric"
                })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  </section>
)}

    {/* PRIVATE CLASS */}
{page === "privateClass" && isLoggedIn && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "1100px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "20px",
          flexWrap: "wrap",
          marginBottom: "10px"
        }}
      >
        <div>
          <p style={goldSmallText}>PRIVATE CLASS</p>
          <h2 style={{ ...sectionHeading, marginBottom: "10px" }}>
            Book a Private Class
          </h2>
        </div>

        <button
          onClick={() => setPage("chooseClass")}
          style={{
            background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
            border: "none",
            color: "#050505",
            padding: "12px 22px",
            borderRadius: "999px",
            cursor: "pointer",
            flexShrink: 0,
            fontFamily: "Georgia, serif",
            fontWeight: "700",
            letterSpacing: "1px",
            boxShadow:
              "0 2px 4px rgba(0,0,0,0.12), 0 6px 18px rgba(242,170,184,0.4)"
          }}
        >
          BACK TO DASHBOARD
        </button>
      </div>

      {(() => {
        const window = privateWindow();
        const today = new Date();
        const monthDate = (window && window.start) || today;
        const year = monthDate.getFullYear();
        const month = monthDate.getMonth();

        const monthName = monthDate.toLocaleString("default", {
          month: "long"
        });

        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstWeekday = new Date(year, month, 1).getDay();
        const adjustedFirst = firstWeekday === 0 ? 6 : firstWeekday - 1;

        return (
          <div style={calendarBox}>
            <h3
              style={{
                color: "#c8a96b",
                textAlign: "center",
                marginBottom: "22px"
              }}
            >
              {monthName} {year}
            </h3>

            <div style={calendarGrid}>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <strong key={`${d}-${i}`} style={{ color: "#000000" }}>
                  {d}
                </strong>
              ))}

              {[
                ...Array(adjustedFirst).fill(null),
                ...Array(daysInMonth)
              ].map((_, i) => {
                if (i < adjustedFirst) {
                  return <div key={`empty-${i}`}></div>;
                }

                const day = i - adjustedFirst + 1;
                const thisDate = new Date(year, month, day);
                const iso = toISODate(thisDate);
                const bookable = isPrivateBookable(thisDate);
                const isSelected = privateDate === iso;

                const mineHere = studentPrivate.some(
                  (b) => b.private_date === iso
                );

                return (
                  <button
                    key={iso}
                    disabled={!bookable}
                    onClick={() => {
                      setPrivateDate(iso);
                      setPrivateSlot("");
                    }}
                    style={{
                      ...dateButton,
                      background: isSelected
                        ? "#c8a96b"
                        : mineHere
                        ? "rgba(200,169,107,0.35)"
                        : bookable
                        ? "rgba(255,255,255,0.45)"
                        : "rgba(0,0,0,0.08)",
                      color: bookable ? "#050505" : "#999",
                      cursor: bookable ? "pointer" : "not-allowed",
                      opacity: bookable ? 1 : 0.45
                    }}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {paymentPending && (
        <p style={{ color: "#a8556a", fontWeight: "600", marginTop: "20px", textAlign: "center" }}>
          Confirming your payment… this takes a few seconds.
        </p>
      )}

      {paymentUnconfirmed && (
        <p style={{ marginTop: "20px", textAlign: "center" }}>
          <span style={{ color: "#000000" }}>
            Still confirming your payment.{" "}
          </span>
          <button
            onClick={() => retryPackageRef.current && retryPackageRef.current()}
            style={{
              background: "none",
              border: "none",
              color: "#8c3d52",
              fontWeight: "700",
              textDecoration: "underline",
              cursor: "pointer",
              fontFamily: "Georgia, serif",
              fontSize: "16px",
              padding: 0
            }}
          >
            Check again
          </button>
        </p>
      )}

      {privateDate && (
        <>
          <h3 style={{ color: "#000000", marginTop: "30px" }}>
            Choose a time for{" "}
            {new Date(`${privateDate}T00:00:00`).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric"
            })}
          </h3>

          <select
            value={privateSlot}
            onChange={(e) => setPrivateSlot(e.target.value)}
            style={{
              width: "100%",
              padding: "16px 46px 16px 20px",
              marginTop: "14px",
              borderRadius: "14px",
              border: "1px solid rgba(0,0,0,0.12)",
              background: "#ffffff",
              color: "#000000",
              fontSize: "16px",
              fontWeight: "500",
              boxSizing: "border-box",
              cursor: "pointer",
              appearance: "none",
              WebkitAppearance: "none",
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M6 9l6 6 6-6' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 18px center",
              backgroundSize: "20px 20px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)"
            }}
          >
            <option value="">Select a time</option>

            {PRIVATE_SLOTS.map((slot) => {
              const taken = privateCountFor(privateDate, slot);
              const full = taken >= PRIVATE_CAPACITY;
              const past = isPrivateSlotPast(privateDate, slot);
              const alreadyMine = studentPrivate.some(
                (b) =>
                  b.private_date === privateDate && b.private_slot === slot
              );

              return (
                <option
                  key={slot}
                  value={slot}
                  disabled={full || alreadyMine || past}
                >
                  {slot}
                  {past
                    ? " — Passed"
                    : alreadyMine
                    ? " — Booked"
                    : full
                    ? " — Taken"
                    : ""}
                </option>
              );
            })}
          </select>

          {privateSlot && (
            <div style={{ marginTop: "18px" }}>
              <p style={{ color: "#000000", fontWeight: "600", margin: "0 0 8px" }}>
                Choose your apparatus
              </p>

              <select
                value={privateApparatus}
                onChange={(e) => setPrivateApparatus(e.target.value)}
                style={{
                  width: "100%",
                  padding: "16px 46px 16px 20px",
                  borderRadius: "14px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#ffffff",
                  color: "#000000",
                  fontSize: "16px",
                  fontWeight: "500",
                  boxSizing: "border-box",
                  cursor: "pointer",
                  appearance: "none",
                  WebkitAppearance: "none",
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none'%3E%3Cpath d='M6 9l6 6 6-6' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 18px center",
                  backgroundSize: "20px 20px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.08)"
                }}
              >
                <option value="">Select apparatus</option>
                {APPARATUS_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          )}

          {privateSlot && privateApparatus && (
            <button
              disabled={privateLoading || paymentPending}
              onClick={() =>
                bookPrivate(privateDate, privateSlot, privateApparatus)
              }
              style={{
                ...goldButtonLarge,
                width: "100%",
                marginTop: "18px"
              }}
            >
              BOOK THIS TIME
            </button>
          )}
        </>
      )}

      {studentPrivate.length > 0 && (
        <div style={{ marginTop: "30px" }}>
          <p style={goldSmallText}>MY PRIVATE CLASSES</p>

          {studentPrivate.map((b) => (
            <div
              key={b.id}
              style={{
                borderTop: "1px solid rgba(0,0,0,0.12)",
                paddingTop: "12px",
                marginTop: "12px"
              }}
            >
              <p style={{ color: "#000000", margin: 0, fontWeight: "600" }}>
                Private Class · {b.private_slot}
              </p>
              <p style={{ color: "#000000", margin: "4px 0 0" }}>
                {new Date(`${b.private_date}T00:00:00`).toLocaleDateString(
                  "en-US",
                  { weekday: "long", month: "long", day: "numeric" }
                )}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  </section>
)}

{/* BOOKING CONFIRMATION */}
{page === "bookingConfirmed" && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "900px" }}>
      <p style={goldSmallText}>BOOKING CONFIRMED ✓</p>

      <h2 style={sectionHeading}>Class Reminder</h2>

      <div style={waiverBox}>
        <h3 style={{ color: "#c8a96b" }}>✅ Before Class</h3>

        <p>✔ Arrive 10-15 minutes early. If you missed warm up you can no longer attend the class. This is for your safety. To avoid injuries.</p>
        {["Aerial Silks", "Aerial Hoop", "Aerial Hammock"].includes(
          lastBookedClass
        ) ? (
          <p>✔ Wear leggings, long sleeves and socks. Do not apply body lotion before class.</p>
        ) : (
          <p>✔ Wear short shorts. Do not apply body lotion before class.</p>
        )}
        <p>✔ Bring water and towel.</p>
        <p>✔ Also bring hold holder, so you can film your progress.</p>
        <p>✔ Advise your instructor of any injuries or pregnancy.</p>

        <br />

        <h3 style={{ color: "#c8a96b" }}>🔄 Rebooking Policy</h3>

        <p>✔ Cancel at least 48 hours before class</p>
        <p>✔ Late cancellations may forfeit credits</p>
        <p>✔ No-shows will forfeit class credits</p>
        <p>✔ Credits are non-transferable</p>
        <p>✔ Package credits expire after 7 days</p>
      </div>

      <button
        onClick={() => setPage("chooseClass")}
        style={{
          ...goldButtonLarge,
          width: "100%",
          marginTop: "25px"
        }}
      >
        CONTINUE TO DASHBOARD
      </button>
    </div>
  </section>
)}
    {/* CONTACT */}
{page === "contact" && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "900px" }}>
      <p style={goldSmallText}>VISIT LEGACY</p>

      <h2 style={sectionHeading}>Contact Us</h2>

      <div style={{ marginBottom: "30px" }}>
        <p style={goldSmallText}>ADDRESS</p>
        <p style={paragraph}>
          Legacy Pole & Aerial Dance Studio 
          Unit 1, 2nd Flr, RCPJC Compound A, Antero Soriano Hwy,
          General Trias, 4107 Cavite
        </p>
      </div>

      <div style={{ marginBottom: "30px" }}>
        <p style={goldSmallText}>PHONE</p>
        <p style={paragraph}>
          +63 905 336 6544 / +63 906 378 2296
        </p>
      </div>

      <div style={{ marginBottom: "30px" }}>
        <p style={goldSmallText}>FOLLOW US</p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            marginTop: "14px",
            flexWrap: "wrap"
          }}
        >
          <a
            href="https://www.facebook.com/legacypolestudio/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Legacy Pole & Aerial Studio on Facebook"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "rgba(255,255,255,0.35)",
              border: "1px solid rgba(255,255,255,0.5)",
              textDecoration: "none",
              transition: "all 0.25s ease"
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="#1877F2">
              <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.45-4.92 8.45-9.94z" />
            </svg>
          </a>

          <a
            href="https://www.instagram.com/legacypoleandaerialstudio"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Legacy Pole & Aerial Studio on Instagram"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "rgba(255,255,255,0.35)",
              border: "1px solid rgba(255,255,255,0.5)",
              textDecoration: "none",
              transition: "all 0.25s ease"
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24">
              <defs>
                <linearGradient id="igGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FEDA75" />
                  <stop offset="25%" stopColor="#FA7E1E" />
                  <stop offset="50%" stopColor="#D62976" />
                  <stop offset="75%" stopColor="#962FBF" />
                  <stop offset="100%" stopColor="#4F5BD5" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igGrad)" />
              <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="3.6" fill="none" stroke="#ffffff" strokeWidth="1.7" />
              <circle cx="12" cy="12" r="3.1" fill="none" stroke="#ffffff" strokeWidth="1.7" />
              <circle cx="16.6" cy="7.4" r="1.15" fill="#ffffff" />
            </svg>
          </a>

          <a
            href="https://www.tiktok.com/@legacy.pole.studi?_r=1&_t=ZS-9AXBBCYVGKL"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Legacy Pole & Aerial Studio on TikTok"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "rgba(255,255,255,0.35)",
              border: "1px solid rgba(255,255,255,0.5)",
              textDecoration: "none",
              transition: "all 0.25s ease"
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24">
              <rect width="24" height="24" rx="5.5" fill="#010101" />
              <g transform="translate(2.5, 2.5) scale(0.8)">
                <path
                  d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-2.31v10.84a2.82 2.82 0 1 1-2-2.7V8.75a5.2 5.2 0 1 0 4.38 5.12V7.7a6.66 6.66 0 0 0 3.73 1.13V6.52a4.4 4.4 0 0 1-2.74-1.82z"
                  fill="#25F4EE"
                  transform="translate(-0.7, -0.7)"
                />
                <path
                  d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-2.31v10.84a2.82 2.82 0 1 1-2-2.7V8.75a5.2 5.2 0 1 0 4.38 5.12V7.7a6.66 6.66 0 0 0 3.73 1.13V6.52a4.4 4.4 0 0 1-2.74-1.82z"
                  fill="#FE2C55"
                  transform="translate(0.7, 0.7)"
                />
                <path
                  d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-2.31v10.84a2.82 2.82 0 1 1-2-2.7V8.75a5.2 5.2 0 1 0 4.38 5.12V7.7a6.66 6.66 0 0 0 3.73 1.13V6.52a4.4 4.4 0 0 1-2.74-1.82z"
                  fill="#ffffff"
                />
              </g>
            </svg>
          </a>
        </div>
      </div>

      <a
        href="https://share.google/AFqMpoBqHNcfTIXGf"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          ...goldButtonLarge,
          display: "inline-block",
          textDecoration: "none",
          marginBottom: "30px"
        }}
      >
        OPEN GOOGLE MAP
      </a>

      <iframe
        title="Legacy Pole & Aerial Studio Google Map"
        src="https://www.google.com/maps?q=Unit%201%2C%202nd%20Flr%2C%20RCPJC%20Compound%20A%2C%20Antero%20Soriano%20Hwy%2C%20General%20Trias%2C%204107%20Cavite&output=embed"
        width="100%"
        height="380"
        style={{
          border: "1px solid rgba(255,255,255,0.35)",
          borderRadius: "24px",
          marginTop: "10px"
        }}
        loading="lazy"
      ></iframe>
    </div>
  </section>
)}
      {/* PACKAGES */}
{page === "packages" && isLoggedIn && (
  <section style={centerPage}>
    <div style={{ ...formCard, maxWidth: "1200px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "20px",
          flexWrap: "wrap",
          marginBottom: "35px"
        }}
      >
        <div>
          <p style={goldSmallText}>STUDENT PACKAGES</p>

          <h2 style={{ ...sectionHeading, fontSize: "60px", marginBottom: "10px" }}>
            Packages & Pricing
          </h2>
        </div>

        <button
          onClick={() => setPage("chooseClass")}
          style={{
            background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
            border: "none",
            color: "#050505",
            padding: "12px 22px",
            borderRadius: "999px",
            cursor: "pointer",
            flexShrink: 0,
            fontFamily: "Georgia, serif",
            fontWeight: "700",
            letterSpacing: "1px",
            boxShadow: "0 2px 4px rgba(0,0,0,0.12), 0 6px 18px rgba(242,170,184,0.4)",
            transition: "all 0.3s ease"
          }}
        >
          BACK TO DASHBOARD
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "24px" }}>
        {[
          {
            name: "Single Pass",
            price: "₱870",
            description: "1 class credit",
            subText: "Pole or Aerial. Valid for 7 days.",
            amount: 87000,
            credits: 1,
            expiry: "7 Days",
            expiryDays: 7
          },
          {
            name: "1 Week Unlimited",
            price: "₱2,600",
            description: "Unlimited classes for 7 days",
            subText: "Best value. Attend as many classes as you like for one week.",
            amount: 260000,
            credits: 7,
            unlimited: true,
            expiry: "6 Days",
            expiryDays: 6,
            popular: true
          },
          {
            name: "Self Studio Practice",
            price: "₱550",
            description: "1 practice hour",
            subText: "For registered students only.",
            amount: 55000,
            credits: 1,
            expiry: "7 Days",
            expiryDays: 7
          },
          {
            name: "Private Class",
            price: "₱2,500",
            description: "One-hour private coaching",
            subText: "Book a solo session with your instructor. Mon–Sat.",
            amount: 250000,
            credits: 1,
            expiry: "7 Days",
            expiryDays: 7
          }
        ].map((pkg) => (
          <div
            key={pkg.name}
            style={{
              ...packageCard,
              minHeight: "330px",
              padding: "34px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              background: "rgba(255,255,255,0.3)",
              backdropFilter: "blur(16px) saturate(150%)",
              WebkitBackdropFilter: "blur(16px) saturate(150%)",
              border: pkg.popular
                ? "2px solid #c8a96b"
                : "1px solid rgba(200,169,107,0.35)",
              boxShadow: pkg.popular
                ? "0 20px 55px rgba(200,169,107,0.25)"
                : "0 15px 40px rgba(0,0,0,0.4)"
            }}
          >
            <div>
              {pkg.popular && (
                <div
                  style={{
                    background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
                    color: "#000",
                    padding: "7px 14px",
                    borderRadius: "999px",
                    display: "inline-block",
                    fontWeight: "bold",
                    marginBottom: "18px",
                    fontSize: "11px",
                    letterSpacing: "2px"
                  }}
                >
                  MOST POPULAR
                </div>
              )}

              <h3 style={{ color: "#000000", fontSize: "24px", marginBottom: "15px" }}>
                {pkg.name}
              </h3>

              <p style={{ fontSize: "46px", fontWeight: "700", color: "#c8a96b", margin: "10px 0" }}>
                {pkg.price}
              </p>

              <p style={{ color: "#000000", fontWeight: "bold", marginBottom: "10px" }}>
                {pkg.description}
              </p>

              <p style={{ color: "#000000", lineHeight: "1.6" }}>
                {pkg.subText}
              </p>
            </div>

            <button
              onClick={() => buyPackage(pkg)}
              style={{ ...goldButton, width: "100%", marginTop: "25px" }}
            >
              Purchase
            </button>
          </div>
        ))}
      </div>
    </div>
  </section>
)}
<a
  href="https://wa.me/639053366544"
  target="_blank"
  rel="noopener noreferrer"
  style={{
    position: "fixed",
    bottom: "22px",
    right: "22px",
    background: "#25D366",
    color: "#000000",
    padding: "14px 20px",
    borderRadius: "999px",
    textDecoration: "none",
    fontWeight: "bold",
    zIndex: 9999,
    boxShadow: "0 10px 30px rgba(0,0,0,0.35)"
  }}
>
  Chat with us
</a>
      {/* FOOTER */}
      <footer style={footer}>
        <h2 style={footerLogo}>LEGACY</h2>

        <p style={footerSub}>POLE & AERIAL DANCE STUDIO</p>

        <p style={{ color: "#000000", marginTop: "20px" }}>
          bookings@legacypolestudio.com
        </p>
      </footer>
    </div>
  );
}

/* STYLES */
const dashboardBox = {
  border: "1px solid rgba(255,255,255,0.5)",
  background: "rgba(255,255,255,0.3)",
  backdropFilter: "blur(14px) saturate(150%)",
  WebkitBackdropFilter: "blur(14px) saturate(150%)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)",
  borderRadius: "24px",
  padding: "24px",
  marginBottom: "28px"
};
const app = {
  minHeight: "100vh",
  backgroundImage: "url('/studio.png')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundAttachment: "fixed",
  color: "#f5f1ea",
  fontFamily: "Georgia, serif"
};

const navbar = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "15px 60px",
  minHeight: "90px",
  borderBottom: "1px solid rgba(255,255,255,0.3)"
};

const logoText = {
  margin: 0,
  color: "#c8a96b",
  letterSpacing: "8px",
  fontSize: "34px",
  fontWeight: "300"
};

const logoSubText = {
  margin: 0,
  color: "#000000",
  letterSpacing: "4px",
  fontSize: "11px"
};

const navLinks = {
  display: "flex",
  gap: "40px",
  alignItems: "center"
};

const navButton = {
  background: "transparent",
  border: "none",
  color: "#000000",
  letterSpacing: "3px",
  fontSize: "12px",
  cursor: "pointer"
};

const goldButton = {
  background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
  color: "#050505",
  border: "none",
  padding: "14px 28px",
  borderRadius: "999px",
  letterSpacing: "3px",
  fontWeight: "700",
  cursor: "pointer"
};

const goldButtonLarge = {
  background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
  color: "#050505",
  border: "none",
  padding: "18px 34px",
  borderRadius: "999px",
  letterSpacing: "3px",
  fontWeight: "700",
  cursor: "pointer"
};

const outlineButton = {
  background: "transparent",
  color: "#c8a96b",
  border: "1px solid rgba(255,255,255,0.7)",
  padding: "18px 34px",
  borderRadius: "999px",
  letterSpacing: "3px",
  fontWeight: "700",
  cursor: "pointer"
};

const hero = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  minHeight: "auto"
};

const heroLeft = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  padding: "20px"
};

const heroRight = {
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  overflow: "hidden"
};

const glowCircle = {
  width: "430px",
  height: "560px",
  borderRadius: "260px 260px 40px 40px",
  border: "1px solid rgba(255,255,255,0.45)",
  boxShadow: "0 40px 120px rgba(0,0,0,0.8)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
};

const bigLetter = {
  fontSize: "230px",
  color: "rgba(200,169,107,0.16)",
  fontWeight: "300"
};

const bigLetterSmall = {
  fontSize: "180px",
  color: "rgba(200,169,107,0.12)"
};

const heroTitle = {
  fontSize: "92px",
  lineHeight: "0.95",
  margin: "20px 0",
  fontWeight: "300",
  color: "#1a1a1a",
  textShadow: "0 2px 18px rgba(255,255,255,0.85)"
};

const goldSmallText = {
  color: "#a8556a",
  letterSpacing: "5px",
  fontSize: "13px",
  textTransform: "uppercase",
  fontWeight: "bold",
  textShadow: "0 1px 8px rgba(255,255,255,0.8)"
};

const goldLine = {
  width: "390px",
  height: "2px",
  background:
    "linear-gradient(90deg, rgba(138,109,47,1) 0%, rgba(138,109,47,0.45) 100%)",
  marginTop: "32px",
  marginBottom: "32px"
};

const paragraph = {
  color: "#3a3a3a",
  fontSize: "18px",
  lineHeight: "1.9",
  textShadow: "0 1px 10px rgba(255,255,255,0.8)"
};

const aboutSection = {
  padding: "100px 70px",
  borderTop: "1px solid rgba(255,255,255,0.35)",
  background: "#000"
};

const aboutGrid = {
  maxWidth: "1180px",
  margin: "0 auto",
  display: "grid",
  gridTemplateColumns: "0.9fr 1.1fr",
  gap: "70px",
  alignItems: "center"
};

const archedPanel = {
  height: "520px",
  borderRadius: "300px 300px 40px 40px",
  border: "1px solid rgba(255,255,255,0.4)",
  background:
    "linear-gradient(180deg, rgba(200,169,107,0.15), rgba(0,0,0,1))",
  display: "flex",
  alignItems: "center",
  justifyContent: "center"
};

const sectionHeading = {
  fontSize: "58px",
  fontWeight: "300",
  margin: "15px 0 30px",
  color: "#000000"
};

const centerPage = {
  minHeight: "auto",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "20px"
};

const formCard = {
  width: "100%",
  maxWidth: "700px",
  background: "rgba(255,255,255,0.35)",
  backdropFilter: "blur(26px) saturate(160%)",
  WebkitBackdropFilter: "blur(26px) saturate(160%)",
  border: "1px solid rgba(255,255,255,0.55)",
  boxShadow:
    "0 24px 60px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.6)",
  borderRadius: "34px",
  padding: "50px"
};

const inputStyle = {
  width: "100%",
  padding: "18px",
  marginBottom: "16px",
  borderRadius: "14px",
  border: "1px solid rgba(255,255,255,0.45)",
  background: "rgba(255,255,255,0.3)",
  color: "#000000",
  fontSize: "16px",
  boxSizing: "border-box"
};

const waiverBox = {
  maxHeight: "420px",
  overflowY: "scroll",
  padding: "25px",
  border: "1px solid rgba(255,255,255,0.5)",
  borderRadius: "20px",
  background: "rgba(255,255,255,0.3)",
  backdropFilter: "blur(16px) saturate(150%)",
  WebkitBackdropFilter: "blur(16px) saturate(150%)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)",
  color: "#000000",
  lineHeight: "1.9",
  fontSize: "15px"
};

const checkboxLabel = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  marginTop: "25px",
  color: "#000000"
};

const packageGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "24px"
};

const packageCard = {
  background: "rgba(255,255,255,0.3)",
  backdropFilter: "blur(16px) saturate(150%)",
  WebkitBackdropFilter: "blur(16px) saturate(150%)",
  border: "1px solid rgba(255,255,255,0.5)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)",
  color: "#000000",
  borderRadius: "26px",
  padding: "28px",
  textAlign: "left",
  cursor: "pointer"
};

const packagePrice = {
  fontSize: "34px",
  fontWeight: "300",
  margin: "18px 0"
};

const footer = {
  background: "rgba(0,0,0,0.15)",
  backdropFilter: "blur(10px)",
  WebkitBackdropFilter: "blur(10px)",
  borderTop: "1px solid rgba(255,255,255,0.25)",
  padding: "20px 20px",
  textAlign: "center"
};

const footerLogo = {
  color: "#c8a96b",
  letterSpacing: "8px",
  fontWeight: "300",
  marginBottom: "8px"
};

const footerSub = {
  color: "#000000",
  letterSpacing: "3px",
  fontSize: "12px",
  marginBottom: "8px"
};
const calendarBox = {
  background:
    "linear-gradient(135deg, #fffdfd 0%, #fdf0f3 22%, #f9dee4 48%, #f2c4ce 76%, #eaa9b8 100%)",
  borderRadius: "30px",
  padding: "30px",
  marginTop: "20px"
};

const calendarGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(7, 1fr)",
  gap: "14px",
  textAlign: "center"
};

const dateButton = {
  border: "none",
  borderRadius: "999px",
  padding: "16px",
  fontSize: "16px",
  cursor: "pointer"
};
const menuButton = {
  display: "block",
  background: "linear-gradient(180deg, #fbd7dd 0%, #f2aab8 100%)",
  border: "1px solid rgba(255,255,255,0.6)",
  color: "#8c3d52",
  fontSize: "24px",
  borderRadius: "12px",
  padding: "6px 12px",
  boxShadow: "0 2px 6px rgba(0,0,0,0.1), 0 4px 12px rgba(242,170,184,0.35)",
  cursor: "pointer"
};

const mobileMenuOpen = {
  position: "absolute",
  top: "55px",
  right: "0",
  background: "rgba(255,255,255,0.28)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.45)",
  boxShadow:
    "0 18px 45px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -1px 0 rgba(255,255,255,0.25)",
  borderRadius: "20px",
  padding: "22px",
  display: "flex",
  flexDirection: "column",
  gap: "18px",
  minWidth: "220px",
  zIndex: 99999
};
