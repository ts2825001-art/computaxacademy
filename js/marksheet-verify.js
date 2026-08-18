var examDatabase = {
    "MS-2026-01": { roll: "CTA-101", msNo: "MS-2026-01", name: "Rahul Kumar", father: "Suresh Prasad", course: "ADCA (Advance Diploma)", sub1: ["Computer Fundamentals & OS", 50, 50, 40, 85], sub2: ["MS-Office Suite", 50, 50, 40, 78], sub3: ["Accounting & Tally Prime", 50, 50, 40, 92], total: "255 / 300", grade: "A+" },
    "MS-2026-02": { roll: "CTA-102", msNo: "MS-2026-02", name: "Amit Singh", father: "Rajesh Singh", course: "TALLY Prime with GST", sub1: ["Accounting Principles", 50, 50, 40, 90], sub2: ["GST Filing & Taxation", 50, 50, 40, 88], sub3: ["Empty Module", 0, 0, 0, 0], total: "178 / 200", grade: "A" }
};

function verifyMarksheet() {
    var inputVal = document.getElementById("rollInput").value.toUpperCase().trim();
    var resultView = document.getElementById("resultView");
    var errorMsg = document.getElementById("errorMsg");
    
    // Fallback filter for direct Roll Number search mapping
    if(inputVal === "CTA-101") inputVal = "MS-2026-01";
    if(inputVal === "CTA-102") inputVal = "MS-2026-02";

    var student = examDatabase[inputVal];

    if (student) {
        document.getElementById("resMSNo").innerText = student.msNo;
        document.getElementById("resRoll").innerText = student.roll;
        document.getElementById("resName").innerText = student.name;
        document.getElementById("resFather").innerText = student.father;
        document.getElementById("resCourse").innerText = student.course;

        var tableBody = document.getElementById("marksTable");
        tableBody.innerHTML = ""; // Clear table

        // Plain string injection loop to ensure 100% execution without array loop errors
        var row1 = `<tr><td style="text-align:left; font-weight:bold;">${student.sub1[0]}</td><td>${student.sub1[1]}</td><td>${student.sub1[2]}</td><td>${student.sub1[3]}</td><td style="font-weight:bold; color:#a70000;">${student.sub1[4]}</td></tr>`;
        var row2 = `<tr><td style="text-align:left; font-weight:bold;">${student.sub2[0]}</td><td>${student.sub2[1]}</td><td>${student.sub2[2]}</td><td>${student.sub2[3]}</td><td style="font-weight:bold; color:#a70000;">${student.sub2[4]}</td></tr>`;
        tableBody.insertAdjacentHTML('beforeend', row1);
        tableBody.insertAdjacentHTML('beforeend', row2);

        if(student.sub3[1] > 0) {
            var row3 = `<tr><td style="text-align:left; font-weight:bold;">${student.sub3[0]}</td><td>${student.sub3[1]}</td><td>${student.sub3[2]}</td><td>${student.sub3[3]}</td><td style="font-weight:bold; color:#a70000;">${student.sub3[4]}</td></tr>`;
            tableBody.insertAdjacentHTML('beforeend', row3);
        }

        var totalRow = `<tr style="background:#fcf8e3; font-weight:bold;"><td style="text-align:left; color:#caa113;">FINAL EVALUATION</td><td colspan="2">Grade: <span style="color:#28a745;">${student.grade}</span></td><td>Total:</td><td style="color:#28a745;">${student.total}</td></tr>`;
        tableBody.insertAdjacentHTML('beforeend', totalRow);

        resultView.style.display = "block"; 
        errorMsg.style.display = "none";
    } else {
        resultView.style.display = "none";
        errorMsg.style.display = "block"; 
    }
}