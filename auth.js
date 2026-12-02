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

// ── Dashboard link: teachers only ────────────────────────────────────────────
// The top bar's Dashboard link is hidden until we know this person is a teacher (the owner, or a
// teachers/{email} record). One read per browser tab session, kept in sessionStorage.
// dashboard.html still does its own access check; this only tidies the student's top bar.
var NAV_OWNER = "ncapellini@hhh.k12.ny.us";
var NAV_TEACHER_KEY = "tt-nav-teacher";
(function () {
  try {
    var st = document.createElement("style");
    st.textContent = 'html:not(.tt-teacher) .topnav a[href="dashboard.html"]{display:none !important}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();
function navShowTeacher(on) {
  try { document.documentElement.classList.toggle("tt-teacher", !!on); } catch (e) {}
}
function navTeacherCheck(user) {
  var email = String((user && user.email) || "").toLowerCase();
  if (!email) { navShowTeacher(false); return; }
  if (email === NAV_OWNER) { navShowTeacher(true); return; }
  var cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(NAV_TEACHER_KEY) || "null"); } catch (e) {}
  if (cached && cached.e === email) { navShowTeacher(cached.t); return; }
  navShowTeacher(false);
  if (!firebase.firestore) return;           // this page has no database: wait for a page that does
  firebase.firestore().collection("teachers").doc(email).get().then(function (s) {
    var t = !!(s && s.exists);
    try { sessionStorage.setItem(NAV_TEACHER_KEY, JSON.stringify({ e: email, t: t })); } catch (e) {}
    navShowTeacher(t);
  }, function () { /* denied or offline: keep it hidden, try again on the next page */ });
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
