import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, getDocs, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { 
  getAuth, 
  onAuthStateChanged, 
  signOut, 
  updateEmail, 
  updatePassword 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

/* ========================================================================== */
/*                            FIREBASE CONFIGURATION                          */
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
const storage = getStorage(app);

/* ========================================================================== */
/*                         LOAD LOGGED-IN ADMIN PROFILE                       */
/* ========================================================================== */

onAuthStateChanged(auth, async (user) => {
  if (user) {
    console.log("✅ Admin logged in:", user.uid);

    try {
      const adminRef = doc(db, "admins", user.uid);
      const adminSnap = await getDoc(adminRef);

      if (adminSnap.exists()) {
        const adminData = adminSnap.data();

        console.log("📋 Admin Firestore data:", adminData);

        // Fill modal fields
        document.getElementById("adminName").value = adminData.fullName || "";
        document.getElementById("adminEmail").value = adminData.email || "";
        document.getElementById("adminContact").value = adminData.contactNumber || "";
        document.getElementById("adminRole").value = adminData.role || "Administrator";

        // Update header & sidebar
        document.getElementById("sidebarProfileName").textContent = adminData.fullName || "Admin";
        document.getElementById("headerProfileName").textContent = adminData.fullName || "Admin";

        // Optional: cache locally
        localStorage.setItem("adminProfile", JSON.stringify(adminData));

        
      } else {
        console.warn("⚠️ No admin data found for this user UID in Firestore.");
      }

    } catch (error) {
      console.error("❌ Error fetching admin profile:", error);
    }
  } else {
    console.log("🚫 No admin is logged in. Redirecting to login page...");
    window.location.href = "login.html"; // redirect if not logged in
  }
});


/* ========================================================================== */
/*                          PROFILE DROPDOWN TOGGLE                           */
/* ========================================================================== */

function initProfileDropdown() {
  const profileDropdown = document.querySelector('.profile-dropdown');
  const profileMenu = document.querySelector('.profile-menu');
  
  if (profileDropdown && profileMenu) {
    // Toggle dropdown on click
    profileDropdown.addEventListener('click', function(e) {
      e.stopPropagation();
      profileMenu.classList.toggle('active');
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
      if (!profileDropdown.contains(e.target)) {
        profileMenu.classList.remove('active');
      }
    });
    
    // Close dropdown when clicking menu items
    const menuItems = profileMenu.querySelectorAll('.profile-menu-item');
    menuItems.forEach(item => {
      item.addEventListener('click', function() {
        setTimeout(() => {
          profileMenu.classList.remove('active');
        }, 100);
      });
    });
  }
}

/* ========================================================================== */
/*                          LOAD DASHBOARD DATA                               */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  // Initialize profile dropdown
  initProfileDropdown();

  

  try {
    // Fetch all students
    const studentsSnapshot = await getDocs(collection(db, "students"));
    document.getElementById("totalStudents").textContent = studentsSnapshot.size;

    // Fetch all results
    const resultsSnapshot = await getDocs(collection(db, "results"));
    document.getElementById("gamesPlayed").textContent = resultsSnapshot.size;

    // Fetch all parents
    const parentsSnapshot = await getDocs(collection(db, "parents"));
    document.getElementById("totalParents").textContent = parentsSnapshot.size;

    /* ======================================================================
       📊 Monthly Comparison Chart by Disorder
       ====================================================================== */
    const disorders = ["Anxiety", "Depression", "ADHD", "ASD"];
    const monthlyDisorderCounts = {};
    disorders.forEach(d => monthlyDisorderCounts[d] = Array(12).fill(0));

    resultsSnapshot.forEach(doc => {
      const data = doc.data();

      if (data.timestamp && data.predictedDisorder && data.scores) {
        const date = data.timestamp.toDate();
        const month = date.getMonth(); // 0 = Jan, 11 = Dec
        const disorder = data.predictedDisorder;

        // Make sure disorder exists in scores and check >40
        if (data.scores[disorder] && data.scores[disorder] > 40) {
          monthlyDisorderCounts[disorder][month] += 1;
        }
      }
    });

    // Chart labels
    const labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const ctxBar = document.getElementById("monthlyBarChart").getContext("2d");

    new Chart(ctxBar, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Anxiety",
            data: monthlyDisorderCounts["Anxiety"],
            backgroundColor: "rgba(255, 99, 132, 0.7)"
          },
          {
            label: "Depression",
            data: monthlyDisorderCounts["Depression"],
            backgroundColor: "rgba(54, 162, 235, 0.7)"
          },
          {
            label: "ADHD",
            data: monthlyDisorderCounts["ADHD"],
            backgroundColor: "rgba(255, 206, 86, 0.7)"
          },
          {
            label: "ASD",
            data: monthlyDisorderCounts["ASD"],
            backgroundColor: "rgba(75, 192, 192, 0.7)"
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: true },
          tooltip: {
            callbacks: {
              label: function(context) {
                return `${context.dataset.label}: ${context.raw} students`;
              }
            }
          },
          title: {
            display: true,
            text: "📊 Monthly Comparison of Students with High Disorder Scores (>40)"
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            title: { display: true, text: "Number of Students" }
          },
          x: {
            title: { display: true, text: "Months" }
          }
        }
      }
    });

  } catch (error) {
    console.error("Error loading dashboard data:", error);
  }
});
/* ========================================================================== */
/*                            USER INFO MODAL LOGIC                           */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("infoModal");
  const closeBtn = document.getElementById("closeInfoModal");
  const editBtn = document.getElementById("editInfoBtn");
  const saveBtn = document.getElementById("saveInfoBtn");
  const formFields = document.querySelectorAll(".info-field");

  // Show modal with student info
  window.showStudentInfo = (studentData) => {
    modal.classList.add("show");
    document.getElementById("studentName").value = studentData.name || "";
    document.getElementById("studentGrade").value = studentData.grade || "";
    document.getElementById("studentSection").value = studentData.section || "";
    document.getElementById("studentParent").value = studentData.parentName || "";
  };

  // Close modal
  closeBtn.addEventListener("click", () => modal.classList.remove("show"));
  window.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("show");
  });

  // Edit mode toggle
  editBtn.addEventListener("click", () => {
    formFields.forEach(f => f.removeAttribute("readonly"));
    saveBtn.style.display = "inline-block";
    editBtn.style.display = "none";
  });

  // Save changes (update Firestore)
  saveBtn.addEventListener("click", async () => {
    const updatedData = {
      name: document.getElementById("studentName").value,
      grade: document.getElementById("studentGrade").value,
      section: document.getElementById("studentSection").value,
      parentName: document.getElementById("studentParent").value
    };

    try {
      const docId = document.getElementById("studentId").value;
      await updateDoc(doc(db, "students", docId), updatedData);

      alert("Student information updated successfully!");
      modal.classList.remove("show");
    } catch (error) {
      console.error("Error updating student:", error);
      alert("Failed to update information.");
    }
  });
});

/* ========================================================================== */
/*          ADMIN PROFILE - FIXED EDITABLE FIELDS (LOCALSTORAGE)             */
/* ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const adminModal = document.getElementById("adminModal");
  const closeAdminModal = document.getElementById("closeAdminModal");
  const editAdminBtn = document.getElementById("editAdminBtn");
  const saveAdminBtn = document.getElementById("saveAdminBtn");
  const profileImg = document.getElementById("adminProfilePic");
  const profileInput = document.getElementById("profileImageInput");

  let uploadedImageBase64 = null;

  // Load admin profile from localStorage on page load
  function loadAdminProfile() {
    const savedProfile = localStorage.getItem('adminProfile');
    
    if (savedProfile) {
      try {
        const profileData = JSON.parse(savedProfile);
        console.log("Loading saved profile:", profileData);
        
        // Update modal input fields
        const adminNameInput = document.getElementById("adminName");
        const adminEmailInput = document.getElementById("adminEmail");
        const adminContactInput = document.getElementById("adminContact");
        const adminRoleInput = document.getElementById("adminRole");
        
        if (adminNameInput) adminNameInput.value = profileData.fullName || "Admin Name";
        if (adminEmailInput) adminEmailInput.value = profileData.email || "";
        if (adminContactInput) adminContactInput.value = profileData.contactNumber || "";
        if (adminRoleInput) adminRoleInput.value = profileData.role || "Administrator";

        // Update profile image if exists
        if (profileData.profileImage) {
          updateAllProfileImages(profileData.profileImage);
        }

        // Update profile name in sidebar and header
        const sidebarName = document.querySelector('.sidebar-profile .profile-name');
        const headerName = document.querySelector('.profile-menu-name');
        if (sidebarName) sidebarName.textContent = profileData.fullName || "Admin Name";
        if (headerName) headerName.textContent = profileData.fullName || "Admin Name";
        
      } catch (error) {
        console.error("Error loading profile:", error);
        setDefaultProfile();
      }
    } else {
      console.log("No saved profile found, using defaults");
      setDefaultProfile();
    }
  }

  // Set default profile values
  function setDefaultProfile() {
    const defaultData = {
      fullName: "Admin Name",
      email: "",
      contactNumber: "",
      role: "Administrator"
    };
    
    const adminNameInput = document.getElementById("adminName");
    const adminEmailInput = document.getElementById("adminEmail");
    const adminContactInput = document.getElementById("adminContact");
    const adminRoleInput = document.getElementById("adminRole");
    
    if (adminNameInput) adminNameInput.value = defaultData.fullName;
    if (adminEmailInput) adminEmailInput.value = defaultData.email;
    if (adminContactInput) adminContactInput.value = defaultData.contactNumber;
    if (adminRoleInput) adminRoleInput.value = defaultData.role;
  }

  // Update all profile images on the page
  function updateAllProfileImages(imageBase64) {
    const images = [
      document.querySelector('.sidebar-profile .profile-img'),
      document.querySelector('.header-profile-img'),
      document.getElementById('adminProfilePic')
    ];

    images.forEach(img => {
      if (img) img.src = imageBase64;
    });
  }

  // Open modal
  window.showAdminProfile = () => {
    if (adminModal) {
      adminModal.classList.add("show");
    }
  };

  // Close modal
  if (closeAdminModal) {
    closeAdminModal.addEventListener("click", () => {
      adminModal.classList.remove("show");
      resetEditMode();
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === adminModal) {
      adminModal.classList.remove("show");
      resetEditMode();
    }
  });

  function resetEditMode() {
    // Set all admin-field inputs back to readonly
    document.querySelectorAll(".admin-field").forEach(f => {
      f.setAttribute("readonly", "readonly");
    });
    
    if (saveAdminBtn) saveAdminBtn.style.display = "none";
    if (editAdminBtn) editAdminBtn.style.display = "inline-block";
    if (profileInput) profileInput.style.display = "none";
    uploadedImageBase64 = null;
  }

  // Enable edit mode
  if (editAdminBtn) {
    editAdminBtn.addEventListener("click", () => {
      // Remove readonly from all admin-field inputs
      document.querySelectorAll(".admin-field").forEach(f => {
        f.removeAttribute("readonly");
      });
      
      if (saveAdminBtn) saveAdminBtn.style.display = "inline-block";
      editAdminBtn.style.display = "none";
      if (profileInput) profileInput.style.display = "block";
      
      console.log("Edit mode enabled - all fields should be editable now");
    });
  }

  // Make profile image clickable in edit mode
  if (profileImg) {
    profileImg.addEventListener("click", () => {
      if (profileInput && profileInput.style.display === "block") {
        profileInput.click();
      }
    });
  }

  // Handle profile image upload (convert to Base64)
  if (profileInput) {
    profileInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file (JPG, PNG, etc.)');
        return;
      }

      // Validate file size (max 2MB for localStorage)
      if (file.size > 2 * 1024 * 1024) {
        alert('Image size should be less than 2MB for best performance.');
        return;
      }

      try {
        console.log("Converting image to Base64...");
        
        // Show loading state
        if (profileImg) profileImg.style.opacity = '0.5';
        
        // Convert image to Base64
        const reader = new FileReader();
        
        reader.onload = function(event) {
          const base64Image = event.target.result;
          
          // Store temporarily
          uploadedImageBase64 = base64Image;
          
          // Update preview immediately
          if (profileImg) {
            profileImg.src = base64Image;
            profileImg.style.opacity = '1';
          }
          
          console.log("Image converted successfully");
          alert("Profile picture selected! Click 'Save Changes' to apply.");
        };
        
        reader.onerror = function(error) {
          console.error("Error reading file:", error);
          if (profileImg) profileImg.style.opacity = '1';
          alert("Failed to read image file.");
        };
        
        reader.readAsDataURL(file);
        
      } catch (error) {
        console.error("Error processing image:", error);
        if (profileImg) profileImg.style.opacity = '1';
        alert(`Failed to process image: ${error.message}`);
      }
    });
  }

  // Save admin profile to localStorage
  if (saveAdminBtn) {
    // Save admin profile
if (saveAdminBtn) {
  saveAdminBtn.addEventListener("click", async () => {
    const adminNameInput = document.getElementById("adminName");
    const adminEmailInput = document.getElementById("adminEmail");
    const adminContactInput = document.getElementById("adminContact");
    const adminRoleInput = document.getElementById("adminRole");

    const fullName = adminNameInput?.value.trim() || "";
    const email = adminEmailInput?.value.trim() || "";
    const contactNumber = adminContactInput?.value.trim() || "";
    const role = adminRoleInput?.value.trim() || "Administrator";

    // Ask new password
    const newPassword = prompt("Enter new password (leave blank to keep current):");

    if (!fullName || !email) {
      alert("Please fill in your name and email.");
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) {
        alert("No authenticated admin found. Please log in again.");
        return;
      }

      // Update Firebase Authentication email
      if (email !== user.email) {
        await updateEmail(user, email);
        console.log("✅ Email updated in Firebase Auth");
      }

      // Update password only if user entered one
      if (newPassword && newPassword.length >= 6) {
        await updatePassword(user, newPassword);
        console.log("✅ Password updated in Firebase Auth");
      }

      // Prepare profile data for localStorage
      const profileData = {
        fullName,
        email,
        contactNumber,
        role,
        updatedAt: new Date().toISOString(),
      };

      if (uploadedImageBase64) {
        profileData.profileImage = uploadedImageBase64;
      }

      // Save to localStorage
      localStorage.setItem("adminProfile", JSON.stringify(profileData));
      console.log("Profile updated locally.");

      // Update UI
      const sidebarName = document.querySelector(".sidebar-profile .profile-name");
      const headerName = document.querySelector(".profile-menu-name");
      if (sidebarName) sidebarName.textContent = fullName;
      if (headerName) headerName.textContent = fullName;

      if (uploadedImageBase64) updateAllProfileImages(uploadedImageBase64);

      alert("✅ Profile updated successfully!");

      resetEditMode();
      adminModal.classList.remove("show");

    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update Firebase profile: " + error.message);
    }
  });
}

  }

  // Load profile when page loads
  loadAdminProfile();
});