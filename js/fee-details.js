function checkStudentFee() {
    var inputVal = document.getElementById("rollSearch").value.toUpperCase().trim();
    var reportSection = document.getElementById("reportView");
    var errorMsg = document.getElementById("errorMsg");
    var rows = document.querySelectorAll(".student-row");
    
    if (inputVal === "") {
        alert("Please enter a Roll Number!");
        return;
    }

    var recordFound = false;

    // Sabhi rows ko pehle loop me hidden set karein
    rows.forEach(function(row) {
        row.style.display = "none";
    });

    // Check matching record loop
    rows.forEach(function(row) {
        var targetId = "row-" + inputVal;
        if (row.id === targetId) {
            row.style.display = "table-row"; // Sirf matching row ko active karega
            recordFound = true;
        }
    });

    if (recordFound) {
        reportSection.style.display = "block"; // Report open karega
        errorMsg.style.display = "none";
    } else {
        reportSection.style.display = "none";
        errorMsg.style.display = "block"; // Error throw karega
    }
}