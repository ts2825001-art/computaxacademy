document.addEventListener("DOMContentLoaded", function() {
    var countdownElement = document.getElementById("countdown");
    var timeLeft = 10;
    
    var interval = setInterval(function() {
        timeLeft--;
        if (countdownElement) {
            countdownElement.textContent = timeLeft;
        }
        
        if (timeLeft <= 0) {
            clearInterval(interval);
            window.location.replace("/pages/home.html");
        }
    }, 1000);
});
