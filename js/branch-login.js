const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyA0CiDwMeFgEg72rZHChAdx32n78Q2GuJ-wDPRJZ2HEkDDmyDLM25j5q8Z4-p2gCew/exec";

function readJSONStorage(key, fallbackValue) {             
    try {                 
        return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallbackValue));             
    } catch (error) {                 
        return fallbackValue;             
    }         
}

async function handleBranchLogin() {             
    const loginInput = document.getElementById('branchCodeInput')?.value.trim();             
    const passwordInput = document.getElementById('branchPassInput')?.value.trim();             
    if (!loginInput || !passwordInput) {                 
        alert("Please enter both Branch Login ID and Password!");                 
        return;             
    }             
    try {                 
        alert("Checking credentials from the Google Sheet server... Please wait a moment.");                 
        const response = await fetch(SCRIPT_URL);                 
        const result = await response.json();                 
        let matchedBranch = null;

        if (result.status === "success" && result.branches) {                     
            matchedBranch = result.branches.find(b =>                          
                (String(b.loginId).trim().toLowerCase() === loginInput.toLowerCase() || String(b.code).trim().toLowerCase() === loginInput.toLowerCase()) &&                          
                String(b.password).trim() === passwordInput                     
            );                 
        }

        if (!matchedBranch) {
            const localBranches = readJSONStorage('computaxAcademyBranches', []);
            matchedBranch = localBranches.find(b => 
                (String(b.loginId).trim().toLowerCase() === loginInput.toLowerCase() || String(b.code).trim().toLowerCase() === loginInput.toLowerCase()) && 
                String(b.password).trim() === passwordInput
            );
        }

        if (matchedBranch) {                         
            if (matchedBranch.status === "Inactive") {                             
                alert("This branch is currently inactive. Please contact the administrator.");                             
                return;                         
            }                         
            localStorage.setItem("branchSession", "true");                         
            localStorage.setItem("userRole", "branch");                         
            localStorage.setItem("isLoggedIn", "true");                         
            localStorage.setItem("activeBranchSession", JSON.stringify(matchedBranch));                         
            localStorage.setItem("currentBranch", JSON.stringify(matchedBranch));                         
            alert(`Welcome! Login successful for branch "${matchedBranch.name}".`);                         
            window.location.href = "branch-dashboard.html";                     
        } else {                         
            alert("Incorrect Login ID or Password!");                     
        }             
    } catch (err) {                 
        console.error("Login Error:", err);                 
        const localBranches = readJSONStorage('computaxAcademyBranches', []);
        const matchedBranch = localBranches.find(b => 
            (String(b.loginId).trim().toLowerCase() === loginInput.toLowerCase() || String(b.code).trim().toLowerCase() === loginInput.toLowerCase()) && 
            String(b.password).trim() === passwordInput
        );
        if (matchedBranch) {
            if (matchedBranch.status === "Inactive") {                             
                alert("This branch is currently inactive. Please contact the administrator.");                             
                return;                         
            } 
            localStorage.setItem("branchSession", "true");                         
            localStorage.setItem("userRole", "branch");                         
            localStorage.setItem("isLoggedIn", "true");                         
            localStorage.setItem("activeBranchSession", JSON.stringify(matchedBranch));                         
            localStorage.setItem("currentBranch", JSON.stringify(matchedBranch));                         
            alert(`Welcome! Login successful for branch "${matchedBranch.name}".`);                         
            window.location.href = "branch-dashboard.html"; 
        } else {
            alert("Server network failure! Please check your internet connection."); 
        }
    }         
}
