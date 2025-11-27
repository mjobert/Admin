import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
// import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { 
  getAuth, 
  onAuthStateChanged, 
  updateEmail, 
  updatePassword 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

/* ========================================================================== */
/*                           FIREBASE CONFIGURATION                           */
/* ========================================================================== */
const firebaseConfig = {
  apiKey: "AIzaSyBXGeHoQyXdoubD-a4Xfj-qXhfkpIY9dmk",
  authDomain: "mentalhealthgame-f2b03.firebaseapp.com",
  projectId: "mentalhealthgame-f2b03",
  storageBucket: "mentalhealthgame-f2b03.firebasestorage.app",
  messagingSenderId: "10088498967",
  appId: "1:10088498967:web:7da35e4f505858f7f4d952"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

/* ========================================================================== */
/*                           LOAD ADMIN PROFILE                               */
/* ========================================================================== */
onAuthStateChanged(auth, async (user) => {
  if (user) {
    console.log("✅ Admin logged in:", user.uid);

    try {
      const adminRef = doc(db, "admins", user.uid);
      const adminSnap = await getDoc(adminRef);

      if (adminSnap.exists()) {
        const adminData = adminSnap.data();
        localStorage.setItem("adminProfile", JSON.stringify(adminData));
        loadAdminProfile();
      } else {
        console.warn("⚠️ No admin data found in Firestore. Loading from localStorage.");
        loadAdminProfile();
      }
    } catch (error) {
      console.error("❌ Error fetching admin data:", error);
      loadAdminProfile();
    }
  } else {
    console.log("🚫 No admin is logged in. Redirecting...");
    window.location.href = "login.html";
  }
});

/* ========================================================================== */
/*                           ADMIN PROFILE LOGIC                              */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const adminModal = document.getElementById("adminModal");
  const closeAdminModal = document.getElementById("closeAdminModal");
  const editAdminBtn = document.getElementById("editAdminBtn");
  const saveAdminBtn = document.getElementById("saveAdminBtn");
  const profileImg = document.getElementById("adminProfilePic");
  const profileInput = document.getElementById("profileImageInput");
  let uploadedImageBase64 = null;

  // Load admin data from localStorage
  function loadAdminProfile() {
    const savedProfile = localStorage.getItem("adminProfile");
    if (savedProfile) {
      try {
        const data = JSON.parse(savedProfile);
        console.log("📋 Loaded admin profile:", data);

        document.getElementById("adminName").value = data.fullName || "Admin";
        document.getElementById("adminEmail").value = data.email || "";
        document.getElementById("adminContact").value = data.contactNumber || "";
        document.getElementById("adminRole").value = data.role || "Administrator";

        if (data.profileImage) updateAllProfileImages(data.profileImage);

        document.getElementById("sidebarProfileName").textContent = data.fullName || "Admin";
        document.getElementById("headerProfileName").textContent = data.fullName || "Admin";
      } catch (err) {
        console.error("Error loading admin profile:", err);
      }
    }
  }

  // Update profile images everywhere
  function updateAllProfileImages(imageBase64) {
    const targets = [
      document.querySelector(".sidebar-profile .profile-img"),
      document.querySelector(".header-profile-img"),
      document.getElementById("adminProfilePic"),
    ];
    targets.forEach(img => { if (img) img.src = imageBase64; });
  }

  // Open modal
  window.showAdminProfile = () => {
    adminModal.classList.add("show");
  };

  // Close modal
  closeAdminModal.addEventListener("click", () => {
    adminModal.classList.remove("show");
    resetEditMode();
  });
  window.addEventListener("click", (e) => {
    if (e.target === adminModal) {
      adminModal.classList.remove("show");
      resetEditMode();
    }
  });

  // Reset modal edit mode
  function resetEditMode() {
    document.querySelectorAll(".admin-field").forEach(f => f.setAttribute("readonly", "readonly"));
    saveAdminBtn.style.display = "none";
    editAdminBtn.style.display = "inline-block";
    profileInput.style.display = "none";
  }

  // Enable edit mode
  editAdminBtn.addEventListener("click", () => {
    document.querySelectorAll(".admin-field").forEach(f => f.removeAttribute("readonly"));
    saveAdminBtn.style.display = "inline-block";
    editAdminBtn.style.display = "none";
    profileInput.style.display = "block";
  });

  // Upload new profile image
  profileImg.addEventListener("click", () => {
    if (profileInput.style.display === "block") profileInput.click();
  });
  profileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Image size must be under 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      uploadedImageBase64 = event.target.result;
      profileImg.src = uploadedImageBase64;
      alert("✅ Image selected! Click 'Save Changes' to apply.");
    };
    reader.readAsDataURL(file);
  });

  // Save profile
  // Save profile
saveAdminBtn.addEventListener("click", async () => {
  const fullName = document.getElementById("adminName").value.trim();
  const email = document.getElementById("adminEmail").value.trim();
  const contactNumber = document.getElementById("adminContact").value.trim();
  const role = document.getElementById("adminRole").value.trim();
  const newPassword = prompt("Enter new password (leave blank to keep current):");

  if (!fullName || !email) {
    alert("Please fill in all required fields.");
    return;
  }

  try {
    const user = auth.currentUser;
    if (!user) {
      alert("No logged-in admin found.");
      return;
    }

    // Update Firebase Auth email and password
    if (email !== user.email) await updateEmail(user, email);
    if (newPassword && newPassword.length >= 6) await updatePassword(user, newPassword);

    // Prepare updated profile data
    const updatedProfile = {
      fullName,
      email,
      contactNumber,
      role,
      updatedAt: new Date().toISOString(),
    };
    if (uploadedImageBase64) updatedProfile.profileImage = uploadedImageBase64;

    // ✅ Update Firestore
    const adminRef = doc(db, "admins", user.uid);
    await updateDoc(adminRef, updatedProfile);

    // ✅ Update localStorage (for faster reload)
    localStorage.setItem("adminProfile", JSON.stringify(updatedProfile));

    // ✅ Update UI
    if (uploadedImageBase64) updateAllProfileImages(uploadedImageBase64);
    document.getElementById("sidebarProfileName").textContent = fullName;
    document.getElementById("headerProfileName").textContent = fullName;

    alert("✅ Profile updated successfully!");
    adminModal.classList.remove("show");
    resetEditMode();
  } catch (error) {
    console.error("Error saving profile:", error);
    alert("❌ Failed to update profile: " + error.message);
  }
});


  // Load profile immediately
  loadAdminProfile();
});
