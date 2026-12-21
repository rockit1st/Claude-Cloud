// ── Firebase config ──────────────────────────────────────────────────────────
// After creating your Firebase project, replace ALL values below with the ones
// from: Firebase Console → Project Settings → Your Apps → SDK setup & config
const firebaseConfig = {
  apiKey:            "AIzaSyBKGSWItkS0HkZcYCTc30C_fTugw1SoymI",
  authDomain:        "techno-teacher-6d631.firebaseapp.com",
  projectId:         "techno-teacher-6d631",
  storageBucket:     "techno-teacher-6d631.firebasestorage.app",
  messagingSenderId: "270196601225",
  appId:             "1:270196601225:web:07efb1169c2b0492313158"
};

const ALLOWED_DOMAIN = "hhh.k12.ny.us";

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// ── Dashboard link: the owner only ───────────────────────────────────────────
// dashboard.html is the owner's page, so its top-bar link shows only for the owner. Each page's <head> hides it
// (html:not(.tt-teacher) ...) before anything is drawn, so students never see it flash; this adds the class for the
// owner and remembers it for this tab ("tt-nav-owner") so the next page shows it right away.
// dashboard.html still does its own access check.
var NAV_OWNER = "ncapellini@hhh.k12.ny.us";
(function () {
  try {   // fallback for a page whose <head> has no hiding rule
    var st = document.createElement("style");
    st.textContent = 'html:not(.tt-teacher) .topnav a[href="dashboard.html"]{display:none !important}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();
function navTeacherCheck(user) {
  var em = String((user && user.email) || "").toLowerCase();
  var on = em === NAV_OWNER && !(window.TTStudentView && window.TTStudentView.active(em));   // not in "View as student"
  try { document.documentElement.classList.toggle("tt-teacher", on); } catch (e) {}
  try { if (on) sessionStorage.setItem("tt-nav-owner", "1"); else sessionStorage.removeItem("tt-nav-owner"); } catch (e) {}
}

firebase.auth().onAuthStateChanged(function (user) {
  navTeacherCheck(user);
  if (!user) {
    window.location.replace("login.html");
    return;
  }

  const domain = String(user.email || "").split("@").pop().toLowerCase();
  if (domain !== ALLOWED_DOMAIN) {
    firebase.auth().signOut().then(function () {
      window.location.replace("login.html?error=domain");
    });
    return;
  }

  // Authenticated + correct domain → show the page
  document.body.style.visibility = "visible";

  var nameEl = document.getElementById("nav-user-name");
  var areaEl = document.getElementById("nav-user-area");
  if (nameEl) nameEl.textContent = user.displayName || user.email;
  if (areaEl) areaEl.style.display = "flex";
});

function signOut() {
  firebase.auth().signOut().then(function () {
    window.location.replace("login.html");
  });
}
