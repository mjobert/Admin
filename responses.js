import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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

/* ========================================================================== */
/*                            DOM ELEMENT REFERENCES                          */
/* ========================================================================== */

const tableBody = document.querySelector("#responsesTable tbody");
const monthFilter = document.getElementById("monthFilter");

// Modal elements
const responsesModal = document.getElementById("responsesModal");
const closeResponsesModalBtn = document.getElementById("closeResponsesModal");
const cancelResponsesModalBtn = document.getElementById("cancelResponsesModal");
const detailsStudentName = document.getElementById("responseStudentName");
const detailsBody = document.getElementById("responseDetailsBody");

// Pagination elements
const prevPageBtn = document.getElementById("prevPage");
const nextPageBtn = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");

/* ========================================================================== */
/*                           PAGINATION VARIABLES                             */
/* ========================================================================== */

let responsesData = []; // Store all responses
let filteredResponses = []; // Store filtered responses
let currentPage = 1;
const rowsPerPage = 10;

/* ========================================================================== */
/*                          LOAD RESPONSES FROM FIREBASE                      */
/* ========================================================================== */

async function loadResponses() {
  tableBody.innerHTML = "";
  responsesData = []; // Reset

  try {
    const querySnapshot = await getDocs(collection(db, "responses"));

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      // Convert Firestore timestamp to JS Date
      const timestamp = data.timestamp ? data.timestamp.toDate() : null;

      responsesData.push({
        id: docSnap.id,
        ...data,
        timestamp
      });
    });

       // ⬇️ SORT BY DATE — NEW CODE
    responsesData.sort((a, b) => {
      if (!a.timestamp) return 1;
      if (!b.timestamp) return -1;
      return b.timestamp - a.timestamp; // latest first
    });

    applyFilters(); // Apply filters and render
  } catch (error) {
    console.error("Error loading responses:", error);
    alert("Failed to load responses. Please try again.");
  }
}

/* ========================================================================== */
/*                        FILTER AND RENDER FUNCTIONS                         */
/* ========================================================================== */

// Apply month filter
function applyFilters() {
  const monthValue = monthFilter.value;

  if (monthValue === "all") {
    filteredResponses = [...responsesData];
  } else {
    filteredResponses = responsesData.filter(r => 
      r.timestamp && r.timestamp.getMonth() === parseInt(monthValue)
    );
  }

  // Reset to page 1 when filter changes
  currentPage = 1;
  renderCurrentPage();
}

// Render the current page based on pagination
function renderCurrentPage() {
  tableBody.innerHTML = "";

  const totalPages = Math.ceil(filteredResponses.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const responsesToShow = filteredResponses.slice(startIndex, endIndex);

  // Render rows for current page
  responsesToShow.forEach((data) => {
    const tr = document.createElement("tr");
    const dateStr = data.timestamp ? data.timestamp.toLocaleDateString() : "N/A";

    tr.innerHTML = `
      <td>${data.fullName || "Unknown"}</td>
      <td>${dateStr}</td>
      <td>
        <button class="view-btn btn-primary-sm" data-id="${data.id}">View Responses</button>
      </td>
    `;
    tableBody.appendChild(tr);
  });

  // Add event listeners to view buttons
  document.querySelectorAll(".view-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = e.target.getAttribute("data-id");
      showResponses(id);
    });
  });

  // Update pagination controls
  updatePaginationControls(totalPages);
}

// Update pagination button states and page info
function updatePaginationControls(totalPages) {
  if (totalPages === 0) {
    pageInfo.textContent = "No responses found";
    prevPageBtn.disabled = true;
    nextPageBtn.disabled = true;
  } else {
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
  }
}

/* ========================================================================== */
/*                          PAGINATION EVENT HANDLERS                         */
/* ========================================================================== */

prevPageBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderCurrentPage();
  }
});

nextPageBtn.addEventListener("click", () => {
  const totalPages = Math.ceil(filteredResponses.length / rowsPerPage);
  if (currentPage < totalPages) {
    currentPage++;
    renderCurrentPage();
  }
});

/* ========================================================================== */
/*                           FILTER EVENT HANDLER                             */
/* ========================================================================== */

monthFilter.addEventListener("change", applyFilters);

/* ========================================================================== */
/*                         MODAL CONTROL FUNCTIONS                            */
/* ========================================================================== */

function openResponsesModal() {
  responsesModal.classList.add("show");
}

function closeResponsesModal() {
  responsesModal.classList.remove("show");
}

closeResponsesModalBtn.addEventListener("click", closeResponsesModal);
cancelResponsesModalBtn.addEventListener("click", closeResponsesModal);

/* ========================================================================== */
/*                        SHOW RESPONSE DETAILS MODAL                         */
/* ========================================================================== */

async function showResponses(responseId) {
  try {
    const docRef = doc(db, "responses", responseId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      alert("No responses found for this student.");
      return;
    }

    const data = docSnap.data();
    detailsStudentName.textContent = data.fullName || "Unknown";
    detailsBody.innerHTML = "";

    if (Array.isArray(data.answers) && data.answers.length > 0) {
      data.answers.forEach(ans => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${ans.questionCode || "N/A"}</td>
          <td>${ans.questionText || "N/A"}</td>
          <td>${ans.selectedAnswer || "N/A"}</td>
        `;
        detailsBody.appendChild(row);
      });
    } else {
      detailsBody.innerHTML = `<tr><td colspan="3">No answers recorded.</td></tr>`;
    }

    openResponsesModal();
  } catch (error) {
    console.error("Error loading response details:", error);
    alert("Failed to load response details. Please try again.");
  }
}

/* ========================================================================== */
/*                              INITIALIZE APP                                */
/* ========================================================================== */

loadResponses();

// ==========================================================================
// PROFILE DROPDOWN TOGGLE (shared for all pages)
// ==========================================================================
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

document.addEventListener("DOMContentLoaded", () => {
  initProfileDropdown();
});