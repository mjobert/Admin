import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  setDoc 
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// 🔹 Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBXGeHoQyXdoubD-a4Xfj-qXhfkpIY9dmk",
  authDomain: "mentalhealthgame-f2b03.firebaseapp.com",
  projectId: "mentalhealthgame-f2b03",
  storageBucket: "mentalhealthgame-f2b03.firebasestorage.app",
  messagingSenderId: "10088498967",
  appId: "1:10088498967:web:7da35e4f505858f7f4d952"
};

// 🔹 Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 🔹 Login logic
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
      await signInWithEmailAndPassword(auth, email, password);
      localStorage.setItem("currentAdmin", email);
      alert("Login successful!");
      window.location.href = "dashboard.html";
    } catch (error) {
      alert("Login failed: " + error.message);
    }
  });
}

// 🔹 Register logic
const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Get form values
    const fullName = document.getElementById("fullName").value.trim();
    const contactNumber = document.getElementById("contactNumber").value.trim();
    const role = document.getElementById("role").value.trim();
    const email = document.getElementById("regUsername").value.trim();
    const password = document.getElementById("regPassword").value.trim();

    try {
      // Create account in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Save admin details in Firestore
      await setDoc(doc(db, "admins", user.uid), {
        fullName: fullName,
        contactNumber: contactNumber,
        role: role,
        email: email,
        createdAt: new Date()
      });

      alert("✅ Registration successful! You can now log in.");
      window.location.href = "index.html";
    } catch (error) {
      alert("❌ Registration failed: " + error.message);
    }
  });
}
