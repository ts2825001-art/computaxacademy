var certDatabase = {
    "CERT-2026-01": { roll: "CTA-101", certNo: "CERT-2026-01", name: "Rahul Kumar", course: "ADCA (Advance Diploma)", grade: "A+" },
    "CERT-2026-02": { roll: "CTA-102", certNo: "CERT-2026-02", name: "Amit Singh", course: "TALLY Prime with GST", grade: "A" }
};

function validateCertificate() {
    var inputVal = document.getElementById("certInput").value.toUpperCase().trim();
    var certCard = document.getElementById("certCard");
    var certError = document.getElementById("certError");
    
    if(inputVal === "CTA-101") inputVal = "CERT-2026-01";
    if(inputVal === "CTA-102") inputVal = "CERT-2026-02";

    var record = certDatabase[inputVal];

    if (record) {
        document.getElementById("cNo").innerText = record.certNo;
        document.getElementById("cRoll").innerText = record.roll;
        document.getElementById("cName").innerText = record.name;
        document.getElementById("cCourse").innerText = record.course;
        document.getElementById("cGrade").innerText = record.grade;

        document.getElementById("displayStudentName").innerText = record.name;
        document.getElementById("displayCourseName").innerText = record.course;

        certCard.style.display = "block"; 
        certError.style.display = "none";
    } else {
        certCard.style.display = "none";
        certError.style.display = "block"; 
    }
}