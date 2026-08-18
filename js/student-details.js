const STUDENT_STORAGE_KEY = "computaxStudents";
    const BRANCH_STORAGE_KEY = "computaxAcademyBranches";

    let loggedRole = "";
    let loggedBranch = null;
    let editingStudentId = "";

    function readJSONStorage(key, fallbackValue) {
        try {
            return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallbackValue));
        } catch (error) {
            return fallbackValue;
        }
    }

    function normalizeValue(value) {
        return String(value || "").trim().toLowerCase();
    }

    function normalizeStudentId(value) {
        return String(value || "").trim().toUpperCase();
    }

    function escapeHTML(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function getAllStudents() {
        const students = readJSONStorage(STUDENT_STORAGE_KEY, []);
        return Array.isArray(students) ? students : [];
    }

    function saveAllStudents(students) {
        localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(students));
    }

    function getAllBranches() {
        const branches = readJSONStorage(BRANCH_STORAGE_KEY, []);
        return Array.isArray(branches) ? branches : [];
    }

    function getStudentId(student) {
        return normalizeStudentId(
            student.studentId ||
            student.studentCode ||
            student.enrollmentNo
        );
    }

    function getStudentName(student) {
        return (
            student.studentName ||
            [
                student.firstName,
                student.middleName,
                student.lastName
            ].filter(Boolean).join(" ").replace(/\s+/g, " ").trim() ||
            "Student"
        );
    }

    function getStudentStatus(student) {
        return normalizeValue(
            student.status ||
            student.admissionStatus ||
            "approved"
        );
    }

    function getStudentBranchCode(student) {
        return normalizeValue(
            student.branchCode ||
            student.branchId ||
            ""
        );
    }

    function getStudentBranchName(student) {
        return String(
            student.branchName ||
            student.branch ||
            "Unassigned Branch"
        ).trim();
    }

    function studentBelongsToLoggedBranch(student) {
        if (!loggedBranch) {
            return false;
        }

        const studentCode = getStudentBranchCode(student);
        const branchCode = normalizeValue(
            loggedBranch.code ||
            loggedBranch.branchCode
        );

        if (studentCode && branchCode) {
            return studentCode === branchCode;
        }

        const studentBranchName = normalizeValue(getStudentBranchName(student));
        const currentBranchName = normalizeValue(
            loggedBranch.name ||
            loggedBranch.branchName
        );

        return studentBranchName === currentBranchName;
    }

    function initializeAccess() {
        loggedRole = normalizeValue(localStorage.getItem("userRole"));

        if (loggedRole === "admin") {
            document.getElementById("loggedRoleText").textContent = "Admin — All Branches";
            document.getElementById("adminBranchFilterGroup").style.display = "flex";
            document.getElementById("branchReadonlyNote").style.display = "none";
            document.getElementById("downloadCsvBtn").style.display = "inline-block";
            populateBranchFilters();
            return true;
        }

        if (
            loggedRole === "branch" &&
            localStorage.getItem("branchSession") === "true"
        ) {
            loggedBranch = readJSONStorage("currentBranch", null);

            if (!loggedBranch) {
                alert("Branch session not found. Please log in again.");
                window.location.replace("home.html");
                return false;
            }

            document.getElementById("loggedRoleText").textContent =
                (loggedBranch.name || "Branch") +
                (loggedBranch.code ? " • " + loggedBranch.code : "");

            document.getElementById("adminBranchFilterGroup").style.display = "none";
            document.getElementById("branchReadonlyNote").style.display = "block";
            document.getElementById("downloadCsvBtn").style.display = "none";
            document.getElementById("actionHeader").style.display = "none";
            return true;
        }

        alert("Admin or Branch Login is required to view this page.");
        window.location.replace("home.html");
        return false;
    }

    function populateBranchFilters() {
        const branches = getAllBranches();
        const branchFilter = document.getElementById("branchFilter");
        const editBranch = document.getElementById("editBranch");

        branchFilter.innerHTML = '<option value="ALL">All Branches</option>';
        editBranch.innerHTML = '<option value="">Select Branch</option>';

        branches.forEach(function(branch) {
            const code = branch.code || branch.branchCode || "";
            const name = branch.name || branch.branchName || "Unnamed Branch";
            const location = branch.location || "";

            const filterOption = document.createElement("option");
            filterOption.value = code;
            filterOption.textContent =
                name + (location ? " — " + location : "");
            branchFilter.appendChild(filterOption);

            const editOption = document.createElement("option");
            editOption.value = code;
            editOption.textContent =
                name + (location ? " — " + location : "");
            editBranch.appendChild(editOption);
        });
    }

    function getVisibleStudents() {
        const searchQuery = normalizeValue(
            document.getElementById("studentSearch").value
        );
        const selectedStatus = normalizeValue(
            document.getElementById("statusFilter").value
        );
        const selectedBranchCode = normalizeValue(
            document.getElementById("branchFilter").value
        );

        return getAllStudents().filter(function(student) {
            if (
                loggedRole === "branch" &&
                !studentBelongsToLoggedBranch(student)
            ) {
                return false;
            }

            if (
                loggedRole === "admin" &&
                selectedBranchCode !== "all" &&
                getStudentBranchCode(student) !== selectedBranchCode
            ) {
                return false;
            }

            if (
                selectedStatus !== "all" &&
                getStudentStatus(student) !== selectedStatus
            ) {
                return false;
            }

            if (searchQuery) {
                const searchableText = [
                    getStudentId(student),
                    getStudentName(student),
                    student.fatherName,
                    student.mobile,
                    student.phone,
                    getStudentBranchName(student),
                    student.course
                ].join(" ").toLowerCase();

                if (!searchableText.includes(searchQuery)) {
                    return false;
                }
            }

            return true;
        });
    }

    function getStatusClass(status) {
        const cleanStatus = normalizeValue(status);

        if (cleanStatus === "approved") {
            return "status-approved";
        }

        if (cleanStatus === "active") {
            return "status-active";
        }

        if (cleanStatus === "pending") {
            return "status-pending";
        }

        if (cleanStatus === "rejected") {
            return "status-rejected";
        }

        return "status-deactive";
    }

    function formatDOB(value) {
        const raw = String(value || "").trim();
        const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);

        if (!match) {
            return raw || "—";
        }

        return match[3] + "/" + match[2] + "/" + match[1];
    }

    function renderStudentTable() {
        const students = getVisibleStudents();
        const tableBody = document.getElementById("studentTable");
        const noDataMessage = document.getElementById("noDataMessage");

        tableBody.innerHTML = "";

        let activeCount = 0;
        let otherCount = 0;

        students.forEach(function(student) {
            const studentId = getStudentId(student);
            const status = getStudentStatus(student);

            if (["active", "approved"].includes(status)) {
                activeCount++;
            } else {
                otherCount++;
            }

            const row = document.createElement("tr");

            const actionHTML = loggedRole === "admin"
                ? `
                    <td>
                        <button
                            class="btn btn-gold btn-small"
                            type="button"
                            onclick="openEditModal('${escapeHTML(studentId)}')"
                        >
                            EDIT
                        </button>

                        <button
                            class="btn btn-red btn-small"
                            type="button"
                            onclick="deleteStudent('${escapeHTML(studentId)}')"
                        >
                            DELETE
                        </button>
                    </td>
                `
                : "";

            row.innerHTML = `
                <td><strong>${escapeHTML(studentId)}</strong></td>
                <td>${escapeHTML(getStudentName(student))}</td>
                <td>${escapeHTML(student.fatherName || "—")}</td>
                <td>${escapeHTML(student.course || "Not Assigned")}</td>
                <td>${escapeHTML(student.mobile || student.phone || "—")}</td>
                <td>${escapeHTML(getStudentBranchName(student))}</td>
                <td>${escapeHTML(formatDOB(student.dob))}</td>
                <td>
                    <span class="status-badge ${getStatusClass(status)}">
                        ${escapeHTML(status.toUpperCase())}
                    </span>
                </td>
                ${actionHTML}
            `;

            tableBody.appendChild(row);
        });

        document.getElementById("totalStudentsCount").textContent = students.length;
        document.getElementById("activeStudentsCount").textContent = activeCount;
        document.getElementById("otherStudentsCount").textContent = otherCount;

        noDataMessage.style.display = students.length ? "none" : "block";
    }

    function clearFilters() {
        document.getElementById("studentSearch").value = "";
        document.getElementById("statusFilter").value = "ALL";

        if (loggedRole === "admin") {
            document.getElementById("branchFilter").value = "ALL";
        }

        renderStudentTable();
    }

    function refreshRecords() {
        if (loggedRole === "admin") {
            populateBranchFilters();
        }

        renderStudentTable();
    }

    function openEditModal(studentId) {
        if (loggedRole !== "admin") {
            return;
        }

        const student = getAllStudents().find(function(item) {
            return getStudentId(item) === normalizeStudentId(studentId);
        });

        if (!student) {
            alert("Student record not found.");
            return;
        }

        editingStudentId = getStudentId(student);

        document.getElementById("editStudentId").value = editingStudentId;
        document.getElementById("editStudentName").value = getStudentName(student);
        document.getElementById("editFatherName").value = student.fatherName || "";
        document.getElementById("editMotherName").value = student.motherName || "";
        document.getElementById("editCourse").value = student.course || "";
        document.getElementById("editMobile").value = student.mobile || student.phone || "";
        document.getElementById("editBranch").value =
            student.branchCode ||
            student.branchId ||
            "";
        document.getElementById("editStatus").value = getStudentStatus(student);

        document.getElementById("editModal").style.display = "flex";
    }

    function closeEditModal() {
        document.getElementById("editModal").style.display = "none";
        editingStudentId = "";
    }

    function saveEditedStudent() {
        if (loggedRole !== "admin" || !editingStudentId) {
            return;
        }

        const students = getAllStudents();
        const studentIndex = students.findIndex(function(student) {
            return getStudentId(student) === editingStudentId;
        });

        if (studentIndex < 0) {
            alert("Student record not found.");
            return;
        }

        const selectedBranchCode = document.getElementById("editBranch").value;
        const selectedBranch = getAllBranches().find(function(branch) {
            return normalizeValue(branch.code || branch.branchCode) ===
                   normalizeValue(selectedBranchCode);
        });

        students[studentIndex].studentName =
            document.getElementById("editStudentName").value.trim();

        students[studentIndex].fatherName =
            document.getElementById("editFatherName").value.trim();

        students[studentIndex].motherName =
            document.getElementById("editMotherName").value.trim();

        students[studentIndex].course =
            document.getElementById("editCourse").value.trim() || "Not Assigned";

        students[studentIndex].mobile =
            document.getElementById("editMobile").value.trim();

        students[studentIndex].phone =
            document.getElementById("editMobile").value.trim();

        students[studentIndex].status =
            document.getElementById("editStatus").value;

        students[studentIndex].admissionStatus =
            document.getElementById("editStatus").value;

        if (selectedBranch) {
            students[studentIndex].branchCode =
                selectedBranch.code || selectedBranch.branchCode || "";

            students[studentIndex].branchName =
                selectedBranch.name || selectedBranch.branchName || "";

            students[studentIndex].branchAddress =
                selectedBranch.location || "";

            students[studentIndex].branchLoginId =
                selectedBranch.loginId || "";
        }

        saveAllStudents(students);
        closeEditModal();
        renderStudentTable();
        alert("Student record successfully updated.");
    }

    function deleteStudent(studentId) {
        if (loggedRole !== "admin") {
            return;
        }

        const normalizedId = normalizeStudentId(studentId);

        if (!confirm("Are you sure you want to delete the student record for " + normalizedId + "?")) {
            return;
        }

        const updatedStudents = getAllStudents().filter(function(student) {
            return getStudentId(student) !== normalizedId;
        });

        saveAllStudents(updatedStudents);
        renderStudentTable();
    }

    function safeCSVValue(value) {
        let text = String(value ?? "");

        if (/^[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    function downloadStudentsCSV() {
        if (loggedRole !== "admin") {
            return;
        }

        const students = getVisibleStudents();

        const headers = [
            "Enrollment Number",
            "Student Name",
            "Father Name",
            "Mother Name",
            "Date of Birth",
            "Mobile",
            "WhatsApp",
            "Batch",
            "Course",
            "Branch Code",
            "Branch Name",
            "Branch Address",
            "Student Address",
            "Aadhar Number",
            "Date of Join",
            "Status"
        ];

        const rows = students.map(function(student) {
            return [
                getStudentId(student),
                getStudentName(student),
                student.fatherName || "",
                student.motherName || "",
                formatDOB(student.dob),
                student.mobile || student.phone || "",
                student.whatsapp || "",
                student.batch || "",
                student.course || "Not Assigned",
                student.branchCode || "",
                getStudentBranchName(student),
                student.branchAddress || "",
                student.address || "",
                student.aadhar || "",
                student.doj || "",
                getStudentStatus(student)
            ].map(safeCSVValue).join(",");
        });

        const csvContent =
            "\uFEFF" +
            headers.map(safeCSVValue).join(",") +
            "\n" +
            rows.join("\n");

        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const link = document.createElement("a");
        const dateStamp = new Date().toISOString().slice(0, 10);

        link.href = URL.createObjectURL(blob);
        link.download = "CompuTax_Students_" + dateStamp + ".csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(function() {
            URL.revokeObjectURL(link.href);
        }, 1000);
    }

    function goBackToDashboard() {
        if (loggedRole === "admin") {
            window.location.href = "admin.html";
            return;
        }

        window.location.href = "branch-dashboard.html";
    }

    window.addEventListener("storage", function(event) {
        if (
            event.key === STUDENT_STORAGE_KEY ||
            event.key === BRANCH_STORAGE_KEY
        ) {
            refreshRecords();
        }
    });

    window.addEventListener("focus", refreshRecords);

    document.getElementById("editModal").addEventListener("click", function(event) {
        if (event.target === this) {
            closeEditModal();
        }
    });

    document.addEventListener("DOMContentLoaded", function() {
        if (initializeAccess()) {
            renderStudentTable();
        }
    });