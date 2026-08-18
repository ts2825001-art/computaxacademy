const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxGQNY3tnxiTpDcvkt3zUgXEOKrxm9xrgtUeHdhCT90_wwmCbEG0AEnpvD-38X2Ba99/exec";
        let currentLogoBase64 = "../assets/images/logo.png";
        const STUDENT_STORAGE_KEY = "computaxStudents";
        const FEE_HISTORY_KEY = "computaxFeeHistory";
        const MARKS_STORAGE_KEY = "computaxStudentMarks";
        const MARKS_REQ_KEY = "computaxMarksheetRequests";
        const CERT_REQ_KEY = "computaxCertificateRequests";

        let loggedInBranch = null;
        let studentsDatabase = [];
        let tempEditPhoto = "";
        let tempEditAadhaar = "";
        let tempEditEdu = "";

        const courseSubjects = {
            "ADCA": [
                { id: 1, name: "Computer Fundamental & OS", thMax: 50, prMax: 50 },
                { id: 2, name: "MS-Office & Internet Suite", thMax: 50, prMax: 50 },
                { id: 3, name: "Financial Accounting & Tally", thMax: 50, prMax: 50 }
            ],
            "DCA": [
                { id: 1, name: "Computer Fundamentals", thMax: 50, prMax: 50 },
                { id: 2, name: "MS Office & Desktop Apps", thMax: 50, prMax: 50 }
            ],
            "TALLY PRIME": [
                { id: 1, name: "Accounting Principles & Tally", thMax: 50, prMax: 50 },
                { id: 2, name: "GST & Taxation Workflow", thMax: 50, prMax: 50 }
            ]
        };

        function readStoredJSON(key, fallback) {
            try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch(e){ return fallback; }
        }

        window.onload = function() {
            let sessionBranch = readStoredJSON("activeBranchSession", null) || readStoredJSON("currentBranch", null);
            if (!sessionBranch) {
                alert("Branch session not found. Please login.");
                window.location.replace("branch-login.html");
                return;
            }
            loggedInBranch = sessionBranch;
            document.getElementById("sidebarBranchIdentity").textContent = loggedInBranch.name || "Branch";
            loadCurrentBranchStudents();
            syncDataFromGoogleSheet().then(() => loadCurrentBranchStudents());
            setInterval(() => { document.getElementById('liveClock').innerText = new Date().toLocaleTimeString(); }, 1000);
        };

        async function syncDataFromGoogleSheet() {
            try {
                let response = await fetch(SCRIPT_URL);
                let result = await response.json();
                if (result.status === "success" && result.students) {
                    let oldData = readStoredJSON(STUDENT_STORAGE_KEY, []);
                    result.students.forEach(ns => {
                        let found = oldData.find(os => (os.studentId || os.roll) === (ns.studentId || ns.roll));
                        if(found) {
                            ns.totalFee = found.totalFee || 7000;
                            ns.discount = found.discount || 0;
                            ns.paidFee = found.paidFee || 0;
                            ns.nextDueDate = found.nextDueDate || "";
                            ns.installmentsCount = found.installmentsCount || 5;
                        }
                    });
                    localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(result.students));
                }
            } catch (e) { console.log("Using cache"); }
        }

        function loadCurrentBranchStudents() {
            let all = readStoredJSON(STUDENT_STORAGE_KEY, []);
            let branchCode = loggedInBranch.code || loggedInBranch.branchCode || "";
            let branchName = loggedInBranch.name || loggedInBranch.branchName || "";

            studentsDatabase = all.filter(s => {
                let sBranchCode = (s.branchCode || "").toString().trim().toUpperCase();
                let sBranchName = (s.branchName || s.branch || "").toString().trim().toUpperCase();
                let lCode = branchCode.toString().trim().toUpperCase();
                let lName = branchName.toString().trim().toUpperCase();

                if (lCode && sBranchCode === lCode) return true;
                if (lName && sBranchName.includes(lName)) return true;
                return false;
            });

            renderAllTables();
            renderFeeManageTable();
            renderFeeDueTable();
            renderFeeHistoryTable();
            renderInstallmentTable();
            renderMarksheetTable();
            renderMarksheetRequestTable();
            renderCertificateRequestTable();
        }

        function fixDriveImageUrl(url) {
            if (!url || typeof url !== 'string') return null;
            var match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
            if (match && match[1]) return "https://lh3.googleusercontent.com/d/" + match[1];
            return url;
        }

        function getStudentPhoto(s) {
            if (!s) return null;
            let keys = ['photo', 'photoData', 'studentPhoto', 'image', 'profilePic', 'photoUrl'];
            for (let k of keys) {
                if (s[k] && typeof s[k] === 'string' && s[k].trim().length > 5) return fixDriveImageUrl(s[k]);
            }
            return null;
        }

        function renderAllTables() {
            let recentTbody = document.getElementById("recentStudentTableBody");
            let allTbody = document.getElementById("allStudentTableBody");
            let activeTbody = document.getElementById("activeStudentTableBody");
            let deactiveTbody = document.getElementById("deactiveStudentTableBody");
            let idCardTbody = document.getElementById("idCardTableBody");

            document.getElementById("statTotalStudents").innerText = studentsDatabase.length;

            let totalCol = 0, totalPend = 0;
            studentsDatabase.forEach(s => {
                let paid = Number(s.paidFee || 0);
                let total = Number(s.totalFee || 7000);
                let disc = Number(s.discount || 0);
                totalCol += paid;
                totalPend += Math.max(0, total - disc - paid);
            });
            document.getElementById("statTotalCollection").innerText = "₹ " + totalCol;
            document.getElementById("statTotalPending").innerText = "₹ " + totalPend;

            if(recentTbody) {
                recentTbody.innerHTML = "";
                studentsDatabase.slice(0, 5).forEach(s => {
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                    recentTbody.innerHTML += `
                        <tr>
                            <td><strong>${s.studentId || s.roll || '-'}</strong></td>
                            <td>${s.studentName || s.name || '-'}</td>
                            <td>${s.course || '-'}</td>
                            <td>${bName}</td>
                            <td><span class="badge-pill badge-success">Approved</span></td>
                            <td>-</td>
                        </tr>
                    `;
                });
            }

            if(allTbody) {
                allTbody.innerHTML = "";
                studentsDatabase.forEach((s, idx) => {
                    let photo = getStudentPhoto(s) || 'https://via.placeholder.com/48';
                    let sid = s.studentId || s.roll || '-';
                    let name = s.studentName || s.name || '-';
                    let father = s.fatherName || '-';
                    let mobile = s.mobile || '-';
                    let course = s.course || '-';
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';

                    allTbody.innerHTML += `
                        <tr>
                            <td><img src="${photo}" class="student-table-photo" alt="Photo"></td>
                            <td><strong>${sid}</strong></td>
                            <td>${name}</td>
                            <td>${father}</td>
                            <td>${mobile}</td>
                            <td>${course}</td>
                            <td>${bName}</td>
                            <td><span class="badge-pill badge-success">Approved</span></td>
                            <td><button class="btn-action-sm btn-edit" onclick="openEditStudentModal(${idx})">Edit Form & Docs</button></td>
                        </tr>
                    `;
                });
            }

            if(activeTbody) {
                activeTbody.innerHTML = "";
                studentsDatabase.forEach(s => {
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                    activeTbody.innerHTML += `
                        <tr>
                            <td><strong>${s.studentId || s.roll || '-'}</strong></td>
                            <td>${s.studentName || s.name || '-'}</td>
                            <td>${s.mobile || '-'}</td>
                            <td>${s.course || '-'}</td>
                            <td>${bName}</td>
                            <td><span class="badge-pill status-active">Active</span></td>
                        </tr>
                    `;
                });
            }

            if(deactiveTbody) {
                deactiveTbody.innerHTML = "";
            }

            if(idCardTbody) {
                idCardTbody.innerHTML = "";
                studentsDatabase.forEach((s, idx) => {
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                    idCardTbody.innerHTML += `
                        <tr>
                            <td style="text-align:center;"><input type="checkbox" class="card-select-checkbox" value="${idx}"></td>
                            <td><strong>${s.studentId || s.roll || '-'}</strong></td>
                            <td>${s.studentName || s.name || '-'}</td>
                            <td>${s.course || '-'}</td>
                            <td>${s.mobile || '-'}</td>
                            <td>${bName}</td>
                            <td><span class="badge-pill status-active">Active</span></td>
                            <td><button class="btn-action-sm btn-idcard" onclick="generateSingleIDCard(${idx})">ID Card</button></td>
                        </tr>
                    `;
                });
            }
        }

        function openEditStudentModal(idx) {
            let s = studentsDatabase[idx];
            if(!s) return;
            document.getElementById("editModalIndex").value = idx;
            document.getElementById("editModalRoll").value = s.studentId || s.roll || '';
            document.getElementById("editModalName").value = s.studentName || s.name || '';
            document.getElementById("editModalFather").value = s.fatherName || '';
            document.getElementById("editModalMother").value = s.motherName || '';
            document.getElementById("editModalCourse").value = s.course || 'ADCA';
            document.getElementById("editModalAadhar").value = s.aadhar || '';
            document.getElementById("editModalDob").value = (s.dob || '').split('T')[0];
            document.getElementById("editModalMobile").value = s.mobile || '';
            document.getElementById("editModalWhatsapp").value = s.whatsapp || '';
            document.getElementById("editModalDoj").value = (s.doj || '').split('T')[0];
            document.getElementById("editModalAddress").value = s.address || '';

            tempEditPhoto = s.photoData || s.photo || s.studentPhoto || "";
            tempEditAadhaar = s.aadhaarPhoto || s.idProof || "";
            tempEditEdu = s.eduPhoto || s.educationDoc || "";

            document.getElementById("editPhotoPreview").innerHTML = tempEditPhoto ? `<img src="${tempEditPhoto}" style="width:40px; height:50px; object-fit:cover; border-radius:4px;">` : "No Photo";
            document.getElementById("editAadhaarPreview").innerHTML = tempEditAadhaar ? `<a href="${tempEditAadhaar}"  >View Current Aadhaar</a>` : "No Aadhaar";
            document.getElementById("editEduPreview").innerHTML = tempEditEdu ? `<a href="${tempEditEdu}"  >View Current Education Doc</a>` : "No Education Doc";

            document.getElementById("editStudentModal").style.display = 'flex';
        }

        function previewEditImage(event, previewId) {
            var file = event.target.files[0];
            if(!file) return;
            var reader = new FileReader();
            reader.onload = function(e) {
                var img = new Image();
                img.onload = function() {
                    var canvas = document.createElement("canvas");
                    var ctx = canvas.getContext("2d");
                    var max_size = 300;
                    var width = img.width;
                    var height = img.height;
                    if (width > height) {
                        if (width > max_size) { height *= max_size / width; width = max_size; }
                    } else {
                        if (height > max_size) { width *= max_size / height; height = max_size; }
                    }
                    canvas.width = width;
                    canvas.height = height;
                    ctx.drawImage(img, 0, 0, width, height);
                    tempEditPhoto = canvas.toDataURL("image/jpeg", 0.7);
                    document.getElementById(previewId).innerHTML = `<img src="${tempEditPhoto}" style="width:40px; height:50px; object-fit:cover; border-radius:4px;">`;
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        function previewEditDoc(event, previewId, docType) {
            var file = event.target.files[0];
            if(!file) return;
            var reader = new FileReader();
            reader.onload = function() {
                if(docType === 'aadharPhoto') tempEditAadhaar = reader.result;
                if(docType === 'eduPhoto') tempEditEdu = reader.result;
                document.getElementById(previewId).innerHTML = `<span style="color:green; font-weight:bold;">New file uploaded successfully!</span>`;
            };
            reader.readAsDataURL(file);
        }

        function saveEditedStudentForm(event) {
            event.preventDefault();
            let idx = Number(document.getElementById("editModalIndex").value);
            let s = studentsDatabase[idx];
            if(s) {
                s.studentName = document.getElementById("editModalName").value.toUpperCase();
                s.name = s.studentName;
                s.fatherName = document.getElementById("editModalFather").value.toUpperCase();
                s.motherName = document.getElementById("editModalMother").value.toUpperCase();
                s.course = document.getElementById("editModalCourse").value;
                s.aadhar = document.getElementById("editModalAadhar").value;
                s.dob = document.getElementById("editModalDob").value;
                s.mobile = document.getElementById("editModalMobile").value;
                s.whatsapp = document.getElementById("editModalWhatsapp").value;
                s.doj = document.getElementById("editModalDoj").value;
                s.address = document.getElementById("editModalAddress").value.toUpperCase();
                
                if(tempEditPhoto) { s.photo = tempEditPhoto; s.photoData = tempEditPhoto; s.studentPhoto = tempEditPhoto; s.photoUrl = tempEditPhoto; }
                if(tempEditAadhaar) { s.aadhaarPhoto = tempEditAadhaar; s.idProof = tempEditAadhaar; s.aadharB64 = tempEditAadhaar; }
                if(tempEditEdu) { s.eduPhoto = tempEditEdu; s.educationDoc = tempEditEdu; s.educationB64 = tempEditEdu; }

                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsDatabase));
                alert("Student Admission Form details and documents updated successfully!");
                closeModal();
                loadCurrentBranchStudents();
            }
        }

        // MARKSHEET ENTRY & PROFESSIONAL PREVIEW
        function renderMarksheetTable(filter = "") {
            let body = document.getElementById("marksheetTableBody");
            if(!body) return;
            body.innerHTML = "";
            let filtered = studentsDatabase.filter(s => {
                let id = (s.studentId || s.roll || '').toLowerCase();
                let name = (s.studentName || s.name || '').toLowerCase();
                return id.includes(filter.toLowerCase()) || name.includes(filter.toLowerCase());
            });

            filtered.forEach(s => {
                let sid = s.studentId || s.roll || '-';
                let name = s.studentName || s.name || '-';
                let course = s.course || '-';
                let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                let photo = getStudentPhoto(s) || 'https://via.placeholder.com/48';

                body.innerHTML += `
                    <tr>
                        <td><img src="${photo}" class="student-table-photo" alt="Photo"></td>
                        <td><strong>${sid}</strong></td>
                        <td>${name}</td>
                        <td>${course}</td>
                        <td>${bName}</td>
                        <td><button class="btn-action-sm btn-edit" onclick="openMarksheetModal('${sid}')">Marks Entry</button></td>
                    </tr>
                `;
            });
        }

        function filterMarksheetTable() {
            let q = document.getElementById("marksheetSearchBox").value;
            renderMarksheetTable(q);
        }

        function openMarksheetModal(id) {
            let s = studentsDatabase.find(x => (x.studentId || x.roll) === id);
            if(!s) return;
            const container = document.getElementById('modalPrintContainer');
            container.className = "";
            document.getElementById("modalPrintBtn").style.display = "inline-block";

            let courseName = (s.course || "ADCA").toUpperCase();
            let subjects = courseSubjects[courseName] || courseSubjects["ADCA"];
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});
            let studentMarks = allMarks[id] || {};

            let rowsHTML = "";
            subjects.forEach((sub, idx) => {
                let m = studentMarks[sub.id] || { thMax: sub.thMax, prMax: sub.prMax, thObt: "", prObt: "" };
                let totalObt = (Number(m.thObt) || 0) + (Number(m.prObt) || 0);
                rowsHTML += `
                    <tr>
                        <td style="border:1px solid #caa113; padding:8px; text-align:center;">${String(sub.id).padStart(2, '0')}</td>
                        <td style="border:1px solid #caa113; padding:8px; text-align:left; font-weight:bold;">${sub.name}</td>
                        <td style="border:1px solid #caa113; padding:8px; text-align:center;"><input type="number" style="width:50px; text-align:center;" value="${sub.thMax}" id="thMax_${sub.id}" readonly></td>
                        <td style="border:1px solid #caa113; padding:8px; text-align:center;"><input type="number" style="width:50px; text-align:center;" value="${sub.prMax}" id="prMax_${sub.id}" readonly></td>
                        <td style="border:1px solid #caa113; padding:8px; text-align:center;"><input type="number" style="width:60px; text-align:center;" value="${m.thObt}" id="thObt_${sub.id}" oninput="calcRowTotal('${sub.id}')"></td>
                        <td style="border:1px solid #caa113; padding:8px; text-align:center;"><input type="number" style="width:60px; text-align:center;" value="${m.prObt}" id="prObt_${sub.id}" oninput="calcRowTotal('${sub.id}')"></td>
                        <td style="border:1px solid #caa113; padding:8px; text-align:center; font-weight:bold; color:#a70000;"><span id="totObt_${sub.id}">${totalObt}</span></td>
                    </tr>
                `;
            });

            container.innerHTML = `
                <div style="text-align:left; padding:10px;">
                    <h3 style="color:var(--primary); margin-bottom:10px;">Marks Entry for ${s.studentName || s.name} (${id})</h3>
                    <div class="table-responsive">
                        <table style="border:1px solid #caa113; width:100%; border-collapse:collapse;">
                            <thead>
                                <tr style="background:#fffdf4;">
                                    <th rowspan="2" style="border:1px solid #caa113; text-align:center;">SL</th>
                                    <th rowspan="2" style="border:1px solid #caa113; text-align:center;">Subject Modules</th>
                                    <th colspan="2" style="border:1px solid #caa113; text-align:center;">Max Marks</th>
                                    <th colspan="2" style="border:1px solid #caa113; text-align:center;">Marks Obtained</th>
                                    <th rowspan="2" style="border:1px solid #caa113; text-align:center;">Total</th>
                                </tr>
                                <tr style="background:#fffdf4;">
                                    <th style="border:1px solid #caa113; text-align:center;">Th</th>
                                    <th style="border:1px solid #caa113; text-align:center;">Pr</th>
                                    <th style="border:1px solid #caa113; text-align:center;">Th</th>
                                    <th style="border:1px solid #caa113; text-align:center;">Pr</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHTML}</tbody>
                        </table>
                    </div>
                    <button class="btn-submit" style="width:100%; margin-top:15px;" onclick="saveStudentMarks('${id}')">Save & Update Marks</button>
                </div>
            `;
            document.getElementById('idCardModal').style.display = 'flex';
        }

        function calcRowTotal(subId) {
            let thObt = Number(document.getElementById(`thObt_${subId}`).value || 0);
            let prObt = Number(document.getElementById(`prObt_${subId}`).value || 0);
            document.getElementById(`totObt_${subId}`).innerText = thObt + prObt;
        }

        function saveStudentMarks(id) {
            let s = studentsDatabase.find(x => (x.studentId || x.roll) === id);
            if(!s) return;
            let courseName = (s.course || "ADCA").toUpperCase();
            let subjects = courseSubjects[courseName] || courseSubjects["ADCA"];
            
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});
            let studentMarks = {};

            subjects.forEach(sub => {
                studentMarks[sub.id] = {
                    thMax: Number(document.getElementById(`thMax_${sub.id}`).value),
                    prMax: Number(document.getElementById(`prMax_${sub.id}`).value),
                    thObt: Number(document.getElementById(`thObt_${sub.id}`).value),
                    prObt: Number(document.getElementById(`prObt_${sub.id}`).value)
                };
            });

            allMarks[id] = studentMarks;
            localStorage.setItem(MARKS_STORAGE_KEY, JSON.stringify(allMarks));
            alert("Marks saved successfully!");
            closeModal();
            loadCurrentBranchStudents();
        }

        // MARKSHEET REQUEST & ULTRA-UNIQUE PROFESSIONAL PREVIEW
        function renderMarksheetRequestTable() {
            let body = document.getElementById("marksheetRequestTableBody");
            if(!body) return;
            body.innerHTML = "";
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});
            let mReqs = readStoredJSON(MARKS_REQ_KEY, {});

            studentsDatabase.forEach(s => {
                let sid = s.studentId || s.roll || '-';
                if(allMarks[sid]) {
                    let status = mReqs[sid] || "Not Requested";
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                    let actionBtn = "";
                    if(status === "Not Requested") {
                        actionBtn = `<button class="btn-action-sm btn-edit" onclick="requestMarksheet('${sid}')">Request Marksheet</button>`;
                    } else if(status === "Pending") {
                        actionBtn = `<span class="badge-pill badge-warning">Pending Approval</span>`;
                    } else if(status === "Approved") {
                        actionBtn = `
                            <button class="btn-action-sm btn-idcard" onclick="previewMarksheet('${sid}')">Unique Preview</button>
                            <button class="btn-action-sm" style="background:#10b981; color:#fff;" onclick="previewMarksheet('${sid}')">Print / Download</button>
                        `;
                    }

                    body.innerHTML += `
                        <tr>
                            <td><strong>${sid}</strong></td>
                            <td>${s.studentName || s.name || '-'}</td>
                            <td>${s.course || '-'}</td>
                            <td>${bName}</td>
                            <td><span class="badge-pill ${status === 'Approved' ? 'badge-success' : (status === 'Pending' ? 'badge-warning' : 'badge-pill')}">${status}</span></td>
                            <td>${actionBtn}</td>
                        </tr>
                    `;
                }
            });
        }

        function requestMarksheet(id) {
            let mReqs = readStoredJSON(MARKS_REQ_KEY, {});
            mReqs[id] = "Pending";
            localStorage.setItem(MARKS_REQ_KEY, JSON.stringify(mReqs));
            alert("Marksheet requested successfully! Waiting for Admin approval.");
            renderMarksheetRequestTable();
            renderCertificateRequestTable();
        }

        function previewMarksheet(id) {
            let s = studentsDatabase.find(x => (x.studentId || x.roll) === id);
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});
            let studentMarks = allMarks[id] || {};
            let courseName = (s.course || "ADCA").toUpperCase();
            let subjects = courseSubjects[courseName] || courseSubjects["ADCA"];
            let photo = getStudentPhoto(s) || 'https://via.placeholder.com/90';

            let rows = "";
            let gMax = 0, gObt = 0;
            subjects.forEach(sub => {
                let m = studentMarks[sub.id] || { thMax: 50, prMax: 50, thObt: 40, prObt: 40 };
                let max = Number(m.thMax) + Number(m.prMax);
                let obt = Number(m.thObt) + Number(m.prObt);
                gMax += max; gObt += obt;
                rows += `
                    <tr>
                        <td style="border:1px solid #a70000; padding:8px; text-align:left; font-weight:bold;">${sub.name}</td>
                        <td style="border:1px solid #a70000; padding:8px; text-align:center;">${m.thMax}</td>
                        <td style="border:1px solid #a70000; padding:8px; text-align:center;">${m.prMax}</td>
                        <td style="border:1px solid #a70000; padding:8px; text-align:center; font-weight:bold;">${max}</td>
                        <td style="border:1px solid #a70000; padding:8px; text-align:center; font-weight:bold; color:#a70000;">${obt}</td>
                    </tr>
                `;
            });

            const container = document.getElementById('modalPrintContainer');
            container.className = "";
            document.getElementById("modalPrintBtn").style.display = "inline-block";

            container.innerHTML = `
                <div style="border:8px double #a70000; padding:25px; background:#fffdf4; text-align:center; position:relative; box-shadow: 0 0 20px rgba(0,0,0,0.15);">
                    <img src="${currentLogoBase64}" style="position:absolute; top:45%; left:50%; transform:translate(-50%, -50%); width:280px; opacity:0.06; pointer-events:none;" alt="Watermark">
                    
                    <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:3px solid #caa113; padding-bottom:12px; margin-bottom:15px;">
                        <img src="${currentLogoBase64}" style="width:65px; height:65px; object-fit:contain;" alt="Logo">
                        <div>
                            <h1 style="color:#a70000; font-size:26px; font-family:'Georgia',serif; font-weight:bold; letter-spacing:1px;">COMPUTAX ACADEMY</h1>
                            <p style="font-size:11px; font-weight:bold; color:#caa113; letter-spacing:2px; text-transform:uppercase;">Statement of Marks & Academic Performance</p>
                        </div>
                        <img src="${photo}" style="width:65px; height:75px; object-fit:cover; border:2px solid #caa113; border-radius:4px;" alt="Student">
                    </div>

                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; text-align:left; font-size:12.5px; background:rgba(202,161,19,0.08); padding:10px 15px; border-radius:6px; border:1px solid #caa113; margin-bottom:15px;">
                        <div><strong>Roll Number:</strong> <span style="color:#a70000; font-weight:bold;">${id}</span></div>
                        <div><strong>Student Name:</strong> <span style="font-weight:bold;">${s.studentName || s.name}</span></div>
                        <div><strong>Father's Name:</strong> ${s.fatherName || '-'}</div>
                        <div><strong>Mother's Name:</strong> ${s.motherName || '-'}</div>
                        <div><strong>Course Enrolled:</strong> <span style="color:#caa113; font-weight:bold;">${courseName}</span></div>
                        <div><strong>Issue Date:</strong> ${new Date().toLocaleDateString("en-IN")}</div>
                    </div>

                    <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:15px;">
                        <thead>
                            <tr style="background:#a70000; color:#fff;">
                                <th style="border:1px solid #a70000; padding:8px; text-align:left;">Subject Description</th>
                                <th style="border:1px solid #a70000; padding:8px; text-align:center;">Theory</th>
                                <th style="border:1px solid #a70000; padding:8px; text-align:center;">Practical</th>
                                <th style="border:1px solid #a70000; padding:8px; text-align:center;">Max Marks</th>
                                <th style="border:1px solid #a70000; padding:8px; text-align:center;">Obtained</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows}
                            <tr style="background:#fff3f3; font-weight:bold;">
                                <td style="border:1px solid #a70000; padding:8px; text-align:left;">AGGREGATE TOTAL</td>
                                <td colspan="2" style="border:1px solid #a70000; padding:8px; text-align:center; color:#28a745;">PERCENTAGE: ${((gObt/gMax)*100).toFixed(2)}%</td>
                                <td style="border:1px solid #a70000; padding:8px; text-align:center;">${gMax}</td>
                                <td style="border:1px solid #a70000; padding:8px; text-align:center; color:#a70000; font-size:14px;">${gObt}</td>
                            </tr>
                        </tbody>
                    </table>

                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:25px; padding-top:10px; border-top:1px solid #caa113;">
                        <div style="border:2px dashed #28a745; color:#28a745; padding:6px 12px; font-weight:bold; font-size:11px; border-radius:4px; transform:rotate(-3deg);">ISO CERTIFIED & VERIFIED</div>
                        <div style="text-align:center; font-size:11px; font-weight:bold;">
                            <div style="height:35px; margin-bottom:2px;"><img src="../assets/images/sig.png" style="height:35px; mix-blend-mode:multiply;" alt="Sign" onerror="this.style.display='none'"></div>
                            <div style="border-top:1px solid #333; width:130px; padding-top:2px;">Examination Controller</div>
                        </div>
                    </div>
                </div>
            `;
            document.getElementById('idCardModal').style.display = 'flex';
        }

        // CERTIFICATE REQUEST & ULTRA-UNIQUE PROFESSIONAL PREVIEW
        function renderCertificateRequestTable() {
            let body = document.getElementById("certificateRequestTableBody");
            if(!body) return;
            body.innerHTML = "";
            let mReqs = readStoredJSON(MARKS_REQ_KEY, {});
            let cReqs = readStoredJSON(CERT_REQ_KEY, {});

            studentsDatabase.forEach(s => {
                let sid = s.studentId || s.roll || '-';
                if(mReqs[sid] === "Approved") {
                    let status = cReqs[sid] || "Not Requested";
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                    let actionBtn = "";
                    if(status === "Not Requested") {
                        actionBtn = `<button class="btn-action-sm btn-edit" onclick="requestCertificate('${sid}')">Request Certificate</button>`;
                    } else if(status === "Pending") {
                        actionBtn = `<span class="badge-pill badge-warning">Pending Approval</span>`;
                    } else if(status === "Approved") {
                        actionBtn = `
                            <button class="btn-action-sm btn-idcard" onclick="previewCertificate('${sid}')">Unique Preview</button>
                            <button class="btn-action-sm" style="background:#10b981; color:#fff;" onclick="previewCertificate('${sid}')">Print / Download</button>
                        `;
                    }

                    body.innerHTML += `
                        <tr>
                            <td><strong>${sid}</strong></td>
                            <td>${s.studentName || s.name || '-'}</td>
                            <td>${s.course || '-'}</td>
                            <td>${bName}</td>
                            <td><span class="badge-pill ${status === 'Approved' ? 'badge-success' : (status === 'Pending' ? 'badge-warning' : 'badge-pill')}">${status}</span></td>
                            <td>${actionBtn}</td>
                        </tr>
                    `;
                }
            });
        }

        function requestCertificate(id) {
            let cReqs = readStoredJSON(CERT_REQ_KEY, {});
            cReqs[id] = "Pending";
            localStorage.setItem(CERT_REQ_KEY, JSON.stringify(cReqs));
            alert("Certificate requested successfully! Waiting for Admin approval.");
            renderCertificateRequestTable();
        }

        function previewCertificate(id) {
            let s = studentsDatabase.find(x => (x.studentId || x.roll) === id);
            let courseName = (s.course || "ADCA").toUpperCase();
            let photo = getStudentPhoto(s) || 'https://via.placeholder.com/90';

            const container = document.getElementById('modalPrintContainer');
            container.className = "";
            document.getElementById("modalPrintBtn").style.display = "inline-block";

            container.innerHTML = `
                <div style="border:12px double #caa113; padding:30px; background:#fffdf4; text-align:center; position:relative; box-shadow: 0 0 25px rgba(0,0,0,0.2);">
                    <img src="${currentLogoBase64}" style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); width:320px; opacity:0.05; pointer-events:none;" alt="Watermark">
                    
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <img src="${currentLogoBase64}" style="width:70px; height:70px; object-fit:contain;" alt="Logo">
                        <div>
                            <h2 style="color:#800000; font-family:'Georgia',serif; font-size:28px; font-weight:bold; letter-spacing:1px;">COMPUTAX ACADEMY</h2>
                            <p style="font-size:10.5px; font-weight:bold; letter-spacing:2.5px; color:#555; text-transform:uppercase;">Excellence in Computer Education & Professional Taxation</p>
                        </div>
                        <img src="${photo}" style="width:70px; height:85px; object-fit:cover; border:2px solid #caa113; border-radius:4px;" alt="Student">
                    </div>

                    <hr style="width:60%; margin:15px auto; border-top:2px solid #caa113;">
                    
                    <h1 style="font-family:'Georgia',serif; font-size:22px; font-style:italic; color:#caa113; margin-bottom:10px;">Certificate of Merit & Professional Completion</h1>
                    <p style="font-size:13px; color:#444; text-transform:uppercase; letter-spacing:1px;">This is proudly presented to</p>
                    
                    <h1 style="color:#a70000; font-family:'Georgia',serif; margin:12px 0; font-size:32px; font-weight:bold; text-decoration:underline; text-decoration-color:#caa113;">${s.studentName || s.name}</h1>
                    
                    <p style="font-size:13.5px; line-height:1.6; color:#333; max-width:680px; margin:0 auto 15px auto;">
                        Son/Daughter of <strong>${s.fatherName || '-'}</strong> (Roll No: <strong>${id}</strong>), having successfully completed the rigorous training curriculum and demonstrated exceptional proficiency in
                    </p>

                    <h3 style="color:#caa113; margin:10px 0; font-size:22px; font-weight:bold; text-transform:uppercase;">${courseName}</h3>
                    
                    <p style="font-size:12px; color:#555; margin-bottom:30px;">with distinction and highest academic standards set by the governing examination board.</p>

                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; padding:0 20px;">
                        <div style="text-align:center; font-size:11px; font-weight:bold; color:#444;">
                            <p>Date: ${new Date().toLocaleDateString("en-IN")}</p>
                            <div style="border-top:1px solid #777; width:130px; margin-top:25px; padding-top:3px;">Issue Date</div>
                        </div>
                        
                        <div style="width:70px; height:70px; background:radial-gradient(circle, #ffe066, #caa113); border-radius:50%; border:2px dashed #fff; display:flex; align-items:center; justify-content:center; color:white; font-weight:bold; font-size:8px; text-align:center; text-transform:uppercase; line-height:1.1; box-shadow:0 4px 8px rgba(0,0,0,0.15);">
                            Official<br>ISO Secure<br>Seal
                        </div>

                        <div style="text-align:center; font-size:11px; font-weight:bold; color:#444;">
                            <div style="height:35px; margin-bottom:2px;"><img src="../assets/images/sig.png" style="height:42px; mix-blend-mode:multiply;" alt="Sign" onerror="this.style.display='none'"></div>
                            <div style="border-top:1px solid #777; width:130px; padding-top:3px;">Managing Director</div>
                        </div>
                    </div>
                </div>
            `;
            document.getElementById('idCardModal').style.display = 'flex';
        }

        // FEE MANAGE TABLE WITH SEARCH FILTER
        function renderFeeManageTable(filter = "") {
            let body = document.getElementById("feeManageTableBody");
            if(!body) return;
            body.innerHTML = "";
            let filtered = studentsDatabase.filter(s => {
                let id = (s.studentId || s.roll || '').toLowerCase();
                let name = (s.studentName || s.name || '').toLowerCase();
                return id.includes(filter.toLowerCase()) || name.includes(filter.toLowerCase());
            });

            filtered.forEach(s => {
                let sid = s.studentId || s.roll || '-';
                let name = s.studentName || s.name || '-';
                let course = s.course || '-';
                let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                let total = Number(s.totalFee || 7000);
                let disc = Number(s.discount || 0);
                let paid = Number(s.paidFee || 0);
                let due = Math.max(0, total - disc - paid);
                let dueDate = s.nextDueDate || '-';
                let installs = s.installmentsCount || 5;

                body.innerHTML += `
                    <tr>
                        <td><strong>${sid}</strong></td>
                        <td>${name}</td>
                        <td>${course}</td>
                        <td>${bName}</td>
                        <td>₹ ${total}</td>
                        <td style="color:#d97706; font-weight:bold;">₹ ${disc}</td>
                        <td>₹ ${paid}</td>
                        <td style="color:${due > 0 ? 'red' : 'green'}; font-weight:bold;">₹ ${due}</td>
                        <td><button class="btn-action-sm btn-edit" onclick="openFeeModal('${sid}')">Manage / Pay Fee</button></td>
                    </tr>
                `;
            });
        }

        function filterFeeManageTable() {
            let q = document.getElementById("feeSearchBox").value;
            renderFeeManageTable(q);
        }

        function renderFeeDueTable() {
            let body = document.getElementById("feeDueTableBody");
            if(!body) return;
            body.innerHTML = "";
            studentsDatabase.forEach(s => {
                let total = Number(s.totalFee || 7000);
                let disc = Number(s.discount || 0);
                let paid = Number(s.paidFee || 0);
                let due = Math.max(0, total - disc - paid);
                let dueDate = s.nextDueDate || '-';
                let installs = s.installmentsCount || 5;

                if (due > 0) {
                    let sid = s.studentId || s.roll || '-';
                    let bName = s.branchName || s.branch || loggedInBranch.name || '-';
                    body.innerHTML += `
                        <tr>
                            <td><strong>${sid}</strong></td>
                            <td>${s.studentName || s.name || '-'}</td>
                            <td>${s.course || '-'}</td>
                            <td>${bName}</td>
                            <td>₹ ${total}</td>
                            <td style="color:#d97706; font-weight:bold;">₹ ${disc}</td>
                            <td>₹ ${paid}</td>
                            <td style="color:red; font-weight:bold;">₹ ${due}</td>
                            <td>${installs}</td>
                            <td>${dueDate}</td>
                            <td><button class="btn-action-sm btn-edit" onclick="openFeeModal('${sid}')">Pay Fee</button></td>
                        </tr>
                    `;
                }
            });
        }

        function renderFeeHistoryTable(filter = "") {
            let body = document.getElementById("feeHistoryTableBody");
            if(!body) return;
            let history = readStoredJSON(FEE_HISTORY_KEY, []);
            body.innerHTML = "";

            let filtered = history.filter(h => {
                let rNo = (h.receiptNo || '').toLowerCase();
                let name = (h.studentName || '').toLowerCase();
                let id = (h.studentId || '').toLowerCase();
                let q = filter.toLowerCase();
                return rNo.includes(q) || name.includes(q) || id.includes(q);
            });

            filtered.forEach((h, idx) => {
                let st = studentsDatabase.find(x => (x.studentId || x.roll) === h.studentId);
                let bName = st ? (st.branchName || st.branch || loggedInBranch.name || '-') : (loggedInBranch.name || '-');
                body.innerHTML += `
                    <tr>
                        <td><strong>${h.receiptNo}</strong></td>
                        <td>${h.date}</td>
                        <td>${h.studentId}</td>
                        <td>${h.studentName}</td>
                        <td>${bName}</td>
                        <td style="color:green; font-weight:bold;">₹ ${h.paidNow}</td>
                        <td>${h.mode}</td>
                        <td><button class="btn-action-sm btn-idcard" onclick="reprintHistoryReceipt(${idx})">Print Receipt</button></td>
                    </tr>
                `;
            });
        }

        function filterFeeHistoryTable() {
            let q = document.getElementById("historySearchBox").value;
            renderFeeHistoryTable(q);
        }

        function renderInstallmentTable(filter = "") {
            let body = document.getElementById("installmentTableBody");
            if(!body) return;
            body.innerHTML = "";
            let filtered = studentsDatabase.filter(s => {
                let id = (s.studentId || s.roll || '').toLowerCase();
                let name = (s.studentName || s.name || '').toLowerCase();
                return id.includes(filter.toLowerCase()) || name.includes(filter.toLowerCase());
            });

            filtered.forEach(s => {
                let sid = s.studentId || s.roll || '-';
                let total = Number(s.totalFee || 7000);
                let disc = Number(s.discount || 0);
                let netFee = Math.max(0, total - disc);
                let installs = Number(s.installmentsCount || 5);
                let perInst = installs > 0 ? Math.round(netFee / installs) : netFee;
                let dueDate = s.nextDueDate || '-';
                let bName = s.branchName || s.branch || loggedInBranch.name || '-';

                body.innerHTML += `
                    <tr>
                        <td><strong>${sid}</strong></td>
                        <td>${s.studentName || s.name || '-'}</td>
                        <td>${s.course || '-'}</td>
                        <td>${bName}</td>
                        <td style="color:red; font-weight:bold;">₹ ${netFee}</td>
                        <td>${installs}</td>
                        <td style="color:#0284c7; font-weight:bold;">₹ ${perInst}</td>
                        <td>${dueDate}</td>
                        <td><button class="btn-action-sm btn-edit" onclick="openFeeModal('${sid}')">Manage Installment</button></td>
                    </tr>
                `;
            });
        }

        function filterInstallmentTable() {
            let q = document.getElementById("installSearchBox").value;
            renderInstallmentTable(q);
        }

        function openFeeModal(id) {
            let s = studentsDatabase.find(x => (x.studentId || x.roll) === id);
            if(!s) return;
            const container = document.getElementById('modalPrintContainer');
            container.className = "";
            document.getElementById("modalPrintBtn").style.display = "inline-block";

            let total = s.totalFee || 7000;
            let disc = s.discount || 0;
            let paid = s.paidFee || 0;
            let due = Math.max(0, total - disc - paid);
            let nextDate = s.nextDueDate || "";
            let installs = s.installmentsCount || 5;
            let defaultReceipt = "REC-" + Date.now().toString().slice(-6);

            container.innerHTML = `
                <div style="text-align:left; padding:10px;">
                    <h3 style="color:var(--primary); margin-bottom:15px;">Fee & Installment Management for ${s.studentName || s.name} (${id})</h3>
                    <form onsubmit="saveFeeAndPrint(event, '${id}')">
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Custom Receipt No.</label>
                            <input type="text" id="modalCustomReceiptNo" value="${defaultReceipt}" required>
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Course Fee (₹)</label>
                            <input type="number" id="modalCourseFee" value="${total}" oninput="calcModalDue()" required>
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Discount Amount (₹)</label>
                            <input type="number" id="modalDiscount" value="${disc}" oninput="calcModalDue()" required>
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Already Paid Amount (₹)</label>
                            <input type="number" id="modalAlreadyPaid" value="${paid}" readonly style="background:#e2e8f0;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Now Paying Amount (₹)</label>
                            <input type="number" id="modalPayNow" value="0" min="0" oninput="calcModalDue()" required>
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Remaining Due Amount (₹)</label>
                            <input type="number" id="modalDueAmount" value="${due}" readonly style="background:#fee2e2; color:red; font-weight:bold;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Number of Installments (e.g. 5)</label>
                            <input type="number" id="modalInstallments" value="${installs}" min="1" oninput="calcInstallmentAmount()" required>
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Per Installment Suggested Amount (₹)</label>
                            <input type="text" id="modalPerInstallment" readonly style="background:#f1f5f9; font-weight:bold; color:#0284c7;">
                        </div>
                        <div class="form-group" style="margin-bottom:10px;">
                            <label>Next Due Date (For Next Installment)</label>
                            <input type="date" id="modalNextDueDate" value="${nextDate}">
                        </div>
                        <div class="form-group" style="margin-bottom:15px;">
                            <label>Payment Mode</label>
                            <select id="modalPayMode">
                                <option value="Cash">Cash</option>
                                <option value="Online / UPI">Online / UPI</option>
                            </select>
                        </div>
                        <button type="submit" class="btn-submit" style="width:100%;">Save & Generate Print Receipts</button>
                    </form>
                </div>
            `;
            document.getElementById('idCardModal').style.display = 'flex';
            calcInstallmentAmount();
        }

        function calcModalDue() {
            let total = Number(document.getElementById("modalCourseFee").value || 0);
            let disc = Number(document.getElementById("modalDiscount").value || 0);
            let paid = Number(document.getElementById("modalAlreadyPaid").value || 0);
            let payNow = Number(document.getElementById("modalPayNow").value || 0);
            let due = Math.max(0, total - disc - paid - payNow);
            document.getElementById("modalDueAmount").value = due;
            calcInstallmentAmount();
        }

        function calcInstallmentAmount() {
            let total = Number(document.getElementById("modalCourseFee").value || 0);
            let disc = Number(document.getElementById("modalDiscount").value || 0);
            let netFee = Math.max(0, total - disc);
            let installs = Number(document.getElementById("modalInstallments").value || 1);
            let perInst = installs > 0 ? Math.round(netFee / installs) : netFee;
            document.getElementById("modalPerInstallment").value = "₹ " + perInst + " (" + installs + " installments from Net Fee ₹ " + netFee + ")";
        }

        function saveFeeAndPrint(event, id) {
            event.preventDefault();
            let s = studentsDatabase.find(x => (x.studentId || x.roll) === id);
            if(s) {
                let customReceiptNo = document.getElementById("modalCustomReceiptNo").value;
                let total = Number(document.getElementById("modalCourseFee").value);
                let disc = Number(document.getElementById("modalDiscount").value);
                let alreadyPaid = Number(document.getElementById("modalAlreadyPaid").value);
                let payNow = Number(document.getElementById("modalPayNow").value);
                let installs = Number(document.getElementById("modalInstallments").value);
                let mode = document.getElementById("modalPayMode").value;
                let nextDueDate = document.getElementById("modalNextDueDate").value;

                s.totalFee = total;
                s.discount = disc;
                s.paidFee = alreadyPaid + payNow;
                s.installmentsCount = installs;
                
                let remainingDue = Number(document.getElementById("modalDueAmount").value);

                if (!nextDueDate && remainingDue > 0) {
                    let d = new Date();
                    d.setMonth(d.getMonth() + 1);
                    nextDueDate = d.toISOString().split('T')[0];
                }
                s.nextDueDate = nextDueDate;

                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsDatabase));

                let history = readStoredJSON(FEE_HISTORY_KEY, []);
                let netFee = Math.max(0, total - disc);
                let perInst = installs > 0 ? Math.round(netFee / installs) : netFee;

                let record = {
                    receiptNo: customReceiptNo,
                    date: new Date().toLocaleDateString("en-IN"),
                    studentId: id,
                    studentName: s.studentName || s.name,
                    course: s.course || '-',
                    paidNow: payNow,
                    totalPaid: s.paidFee,
                    dueAmount: remainingDue,
                    dueDate: remainingDue > 0 ? (nextDueDate || '-') : 'Fully Paid',
                    installmentAmount: perInst,
                    mode: mode
                };
                history.unshift(record);
                localStorage.setItem(FEE_HISTORY_KEY, JSON.stringify(history));

                alert("Fee updated and saved successfully!");
                loadCurrentBranchStudents();
                renderReceiptHTML(record);
            }
        }

        function renderReceiptHTML(h) {
            const container = document.getElementById('modalPrintContainer');
            container.className = "";
            document.getElementById("modalPrintBtn").style.display = "inline-block";

            function buildSingleReceipt(title) {
                return `
                    <div class="receipt-print-box" style="border:2px solid #000; padding:15px; margin-bottom:15px; text-align:left; background:#fff; position:relative; overflow:hidden;">
                        <img src="${currentLogoBase64}" style="position:absolute; top:45%; left:50%; transform:translate(-50%, -50%); width:100px; opacity:0.08; pointer-events:none;" alt="Watermark">
                        
                        <div style="display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:5px;">
                            <img src="${currentLogoBase64}" style="width:32px; height:32px; object-fit:contain;" alt="Logo">
                            <h4 style="color:#a70000; margin:0; font-size:15px;">COMPUTAX ACADEMY - ${title}</h4>
                        </div>
                        <hr style="margin-bottom:10px; border-top:1px solid #000;">
                        
                        <p><strong>Receipt No:</strong> ${h.receiptNo} &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Date:</strong> ${h.date}</p>
                        <p><strong>Roll No:</strong> ${h.studentId} &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Student Name:</strong> ${h.studentName}</p>
                        <p><strong>Course:</strong> ${h.course}</p>
                        <p><strong>Amount Paid Now:</strong> <span style="color:green; font-weight:bold;">₹ ${h.paidNow}</span> (${h.mode})</p>
                        <p><strong>Total Paid Till Date:</strong> ₹ ${h.totalPaid}</p>
                        <p><strong>Next Installment Amount:</strong> <span style="color:#0284c7; font-weight:bold;">₹ ${h.installmentAmount || 0}</span></p>
                        <p><strong>Next Due Amount:</strong> <span style="color:red; font-weight:bold;">₹ ${h.dueAmount}</span> &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Next Due Date:</strong> ${h.dueDate}</p>
                        
                        <div style="display:flex; justify-content:flex-end; margin-top:25px; font-size:12px; font-weight:bold;">
                            <span>Authorized Signatory</span>
                        </div>
                    </div>
                `;
            }

            container.innerHTML = buildSingleReceipt("STUDENT COPY") + buildSingleReceipt("BRANCH COPY");
            document.getElementById('idCardModal').style.display = 'flex';
        }

        function reprintHistoryReceipt(idx) {
            let history = readStoredJSON(FEE_HISTORY_KEY, []);
            if(history[idx]) {
                renderReceiptHTML(history[idx]);
            }
        }

        function renderIDCardsToModal(studentList) {
            const container = document.getElementById('modalPrintContainer');
            container.className = "print-cards-wrapper";
            container.innerHTML = '';
            document.getElementById("modalPrintBtn").style.display = "inline-block";

            studentList.forEach((student, i) => {
                let qrId = `qrcode_${i}`;
                let photoUrl = getStudentPhoto(student) || 'https://via.placeholder.com/60';
                let enrNo = student.studentId || student.roll || "-";
                let name = student.studentName || student.name || "-";
                let course = student.course || "-";
                let dob = (student.dob || student.DOB || "").toString().split('T')[0] || "-";
                let doj = (student.doj || student.DOJ || "").toString().split('T')[0] || "-";
                let mobile = student.mobile || "-";
                let bAddress = loggedInBranch.location || "Sarna-Karnamepur Road, Shahpur - 802165";

                container.innerHTML += `
                    <div class="id-card-container">
                        <img src="${currentLogoBase64}" class="watermark-logo" alt="Watermark">
                        <div class="id-card-top-header">
                            <img src="${currentLogoBase64}" alt="Logo">
                            <h3>CompuTax Academy</h3>
                        </div>
                        <div class="id-card-sub-banner">STUDENT ID CARD</div>
                        <div class="id-card-middle">
                            <img src="${photoUrl}" class="id-card-photo" alt="Photo">
                            <div class="qrcode-wrapper"><div id="${qrId}"></div></div>
                        </div>
                        <div class="id-card-details">
                            <table>
                                <tr><td><strong>Roll No.:</strong> ${enrNo}</td></tr>
                                <tr><td><strong>Name:</strong> ${name}</td></tr>
                                <tr><td><strong>Course:</strong> ${course}</td></tr>
                                <tr><td><strong>DOB:</strong> ${dob}</td></tr>
                                <tr><td><strong>DOJ:</strong> ${doj}</td></tr>
                                <tr><td><strong>Mob. No.:</strong> +91 ${mobile}</td></tr>
                            </table>
                        </div>
                        <div class="sign-section">
                            <div class="director-sign-box">
                                <img src="../assets/images/sig.png" class="director-sign-img" alt="Sign" onerror="this.style.display='none'">
                                <div class="director-sign-line">Authorized Signature</div>
                            </div>
                        </div>
                        <div class="id-card-footer">
                            <div><strong class="footer-address">Address: ${bAddress}</strong></div>
                            <div><strong>Email:</strong> computaxacademy@gmail.com</div>
                            <div><strong>Mob.:</strong> +91 81023 49301</div>
                        </div>
                    </div>
                `;
            });

            setTimeout(() => {
                studentList.forEach((student, i) => {
                    let qrContainer = document.getElementById(`qrcode_${i}`);
                    if (qrContainer) {
                        qrContainer.innerHTML = "";
                        let enrNo = student.studentId || student.roll || "-";
                        let name = student.studentName || student.name || "-";
                        let course = student.course || "-";
                        let dob = (student.dob || "").toString().split('T')[0] || "-";
                        let doj = (student.doj || "").toString().split('T')[0] || "-";
                        let mobile = student.mobile || "-";
                        let qrData = `Roll No: ${enrNo}\nName: ${name}\nCourse: ${course}\nDOB: ${dob}\nDOJ: ${doj}\nMob: +91 ${mobile}`;
                        new QRCode(qrContainer, { text: qrData, width: 72, height: 72 });
                    }
                });
            }, 100);

            document.getElementById('idCardModal').style.display = 'flex';
        }

        function toggleSelectAllCards(master) {
            document.querySelectorAll(".card-select-checkbox").forEach(cb => cb.checked = master.checked);
        }

        function generateSingleIDCard(idx) {
            renderIDCardsToModal([studentsDatabase[idx]]);
        }

        function generateBulkIDCards() {
            let cbs = document.querySelectorAll(".card-select-checkbox:checked");
            if(cbs.length === 0) { alert("Select at least one student!"); return; }
            let list = [];
            cbs.forEach(cb => list.push(studentsDatabase[cb.value]));
            renderIDCardsToModal(list);
        }

        function switchTab(event, tabId) {
            document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
            let target = document.getElementById(tabId);
            if(target) target.classList.add("active");
        }

        function toggleDropdown(btn) {
            let drop = btn.nextElementSibling;
            let arrow = btn.querySelector('.arrow-icon');
            if (drop.style.display === "block") {
                drop.style.display = "none";
                if(arrow) arrow.classList.remove('rotate');
            } else {
                drop.style.display = "block";
                if(arrow) arrow.classList.add('rotate');
            }
        }

        function closeModal() {
            document.getElementById('editStudentModal').style.display = 'none';
            document.getElementById('idCardModal').style.display = 'none';
        }

        function logoutBranch() {
            if(confirm("Are you sure you want to log out?")) {
                localStorage.removeItem("branchSession");
                window.location.replace("branch-login.html");
            }
        }