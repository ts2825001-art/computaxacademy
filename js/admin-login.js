function handleAdminLogin() {             
    const id = document.getElementById('adminCodeInput').value.trim();             
    const password = document.getElementById('adminPassInput').value.trim();             
    if (!id || !password) {                 
        alert('Admin ID and Password are required!');                 
        return;             
    }             
    if (id === 'CTA-ADMIN' && password === '12345') {                 
        localStorage.setItem('userRole', 'admin');                 
        localStorage.setItem('isLoggedIn', 'true');                 
        localStorage.setItem('adminSession', 'true');                 
        document.getElementById('adminCodeInput').value = '';                 
        document.getElementById('adminPassInput').value = '';                 
        window.location.href = './admin.html';             
    } else {                 
        alert('Invalid Admin ID or Password!');             
    }         
}
