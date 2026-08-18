// Session verification check at the top
if (localStorage.getItem("adminSession") !== "true") {
    alert("Admin session not found. Please login.");
    window.location.replace("admin-login.html");
}

function logoutAdmin() {
    if(confirm("Are you sure you want to log out?")) {
        localStorage.removeItem("adminSession");
        localStorage.removeItem("userRole");
        localStorage.removeItem("isLoggedIn");
        window.location.replace("admin-login.html");
    }
}

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxGQNY3tnxiTpDcvkt3zUgXEOKrxm9xrgtUeHdhCT90_wwmCbEG0AEnpvD-38X2Ba99/exec";    
        const BRANCH_STORAGE_KEY = "computaxAcademyBranches";    
        const STUDENT_STORAGE_KEY = "computaxStudents";    
        const COURSE_STORAGE_KEY = "computaxCourses";
        const MARKS_REQ_KEY = "computaxMarksheetRequests";
        const CERT_REQ_KEY = "computaxCertificateRequests";
        const MARKS_STORAGE_KEY = "computaxStudentMarks";        

        let branchesData = [];        
        let studentsData = [];        
        let coursesData = [];
        let tempEditPhoto = "";
        let tempEditAadhaar = "";
        let tempEditEdu = "";

        function readStorageArray(key) {            
            try { const value = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(value) ? value : []; } 
            catch (error) { return []; }        
        }        

        document.addEventListener("DOMContentLoaded", async () => {            
            await syncDataFromSheetAndLoad();
            initChart();        
        });

        async function syncDataFromSheetAndLoad() {
            try {
                let response = await fetch(SCRIPT_URL);
                let result = await response.json();
                if (result.status === "success") {
                    if (result.branches && result.branches.length > 0) {
                        localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(result.branches));
                    }
                    if (result.students && result.students.length > 0) {
                        localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(result.students));
                    }
                }
            } catch (err) {
                console.log("Using local cache");
            }
            loadAllData();
        }

        function loadAllData() {
            branchesData = readStorageArray(BRANCH_STORAGE_KEY);            
            studentsData = readStorageArray(STUDENT_STORAGE_KEY);
            coursesData = readStorageArray(COURSE_STORAGE_KEY);
            
            if(coursesData.length === 0) {
                coursesData = [
                    { name: 'ADCA', duration: '12 Months', fee: 7000, discount: 1000, installment: 'Yes' },
                    { name: 'DCA', duration: '6 Months', fee: 4500, discount: 500, installment: 'Yes' },
                    { name: 'Tally Prime', duration: '3 Months', fee: 5000, discount: 500, installment: 'No' }
                ];
                localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(coursesData));
            }
            
            renderBranchesTable();            
            refreshBranchSelectors();            
            renderStudentsTable(studentsData);        
            renderCoursesTable();
        }

        function renderBranchesTable() {            
            const body = document.getElementById("branchTableBody");            
            if (!body) return;            
            if (branchesData.length === 0) {                
                body.innerHTML = `<tr><td colspan="6" style="text-align:center;">No Branch Added Yet.</td></tr>`;            
            } else {                
                body.innerHTML = branchesData.map((branch, index) => `                    
                    <tr>                        
                        <td><strong>${branch.code}</strong></td>                        
                        <td>${branch.name}</td>                        
                        <td>${branch.location}</td>                        
                        <td><strong>${branch.loginId || "Not Set"}</strong></td>                        
                        <td>
                            <span class="badge ${branch.status === 'Active' || !branch.status ? 'badge-success' : 'badge-warning'}" style="cursor:pointer;" onclick="toggleBranchStatus(${index})" title="Click to toggle status">
                                ${branch.status || 'Active'}
                            </span>
                        </td>                        
                        <td>                        
                            <button class="btn-action-sm btn-action-blue" onclick="openBranchModal(${index})">Edit</button>                            
                            <button class="btn-action-sm btn-action-red" onclick="deleteBranch(${index})">Delete</button>                        
                        </td>                        
                    </tr>                    
                `).join("");            
            }            
            document.getElementById("countBranches").innerText = branchesData.length;            
        }        

        async function toggleBranchStatus(index) {
            let b = branchesData[index];
            if(b) {
                b.status = (b.status === 'Active' || !b.status) ? 'Inactive' : 'Active';
                localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(branchesData));
                renderBranchesTable();
                
                try {
                    await fetch(SCRIPT_URL, {
                        method: 'POST',
                        mode: 'no-cors',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: "saveBranch", ...b })
                    });
                } catch(e) { console.log(e); }

                alert("Branch status updated to " + b.status);
            }
        }

        async function deleteBranch(index) {
            if (confirm("Are you sure you want to delete this branch?")) {
                let deletedBranch = branchesData[index];
                branchesData.splice(index, 1);
                localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(branchesData));
                renderBranchesTable();
                refreshBranchSelectors();

                try {
                    await fetch(SCRIPT_URL, {
                        method: 'POST',
                        body: JSON.stringify({ action: "deleteBranch", code: deletedBranch.code })
                    });
                } catch(e) { console.log(e); }

                alert("Branch deleted successfully from system & sheet!");
            }
        }

        function openBranchModal(index = -1) {
            document.getElementById("editingBranchIndex").value = index;
            if(index >= 0) {
                let b = branchesData[index];
                document.getElementById("branchCodeInput").value = b.code || '';
                document.getElementById("branchNameInput").value = b.name || '';
                document.getElementById("branchLocationInput").value = b.location || '';
                document.getElementById("branchLoginIdInput").value = b.loginId || '';
                document.getElementById("branchPasswordInput").value = b.password || '';
                document.getElementById("branchStatusInput").value = b.status || 'Active';
            } else {
                document.getElementById("branchCodeInput").value = "";
                document.getElementById("branchNameInput").value = "";
                document.getElementById("branchLocationInput").value = "";
                document.getElementById("branchLoginIdInput").value = "";
                document.getElementById("branchPasswordInput").value = "";
                document.getElementById("branchStatusInput").value = "Active";
            }
            openModal("branchModal");
        }

        async function saveBranch() {
            let index = parseInt(document.getElementById("editingBranchIndex").value);
            let bObj = {
                action: "saveBranch",
                code: document.getElementById("branchCodeInput").value,
                name: document.getElementById("branchNameInput").value,
                location: document.getElementById("branchLocationInput").value,
                loginId: document.getElementById("branchLoginIdInput").value,
                password: document.getElementById("branchPasswordInput").value,
                status: document.getElementById("branchStatusInput").value
            };
            
            let existingBranches = readStorageArray(BRANCH_STORAGE_KEY);
            if(index >= 0) {
                existingBranches[index] = bObj;
            } else {
                existingBranches.push(bObj);
            }

            branchesData = existingBranches;
            localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(branchesData));
            renderBranchesTable();
            refreshBranchSelectors();
            closeModal("branchModal");

            try {
                await fetch(SCRIPT_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bObj)
                });
                alert("Branch Successfully Saved & Synced to Google Sheet!");
            } catch(e) {
                console.log(e);
                alert("Branch saved locally!");
            }
        }

        function refreshBranchSelectors() {
            let filter = document.getElementById("branchFilter");
            if(filter) {
                filter.innerHTML = '<option value="ALL">All Branches</option>';
                branchesData.forEach(b => filter.innerHTML += `<option value="${b.code}">${b.name}</option>`);
            }
        }

        function renderStudentsTable(data) {            
            const tableBody = document.getElementById("studentTableBody");            
            const statusBody = document.getElementById("studentStatusBody");
            const marksheetBody = document.getElementById("marksheetAdminTableBody");
            const certBody = document.getElementById("certAdminTableBody");

            tableBody.innerHTML = "";            
            statusBody.innerHTML = "";            
            if(marksheetBody) marksheetBody.innerHTML = "";
            if(certBody) certBody.innerHTML = "";

            let mReqsObj = readStoredJSON(MARKS_REQ_KEY, {});
            let cReqsObj = readStoredJSON(CERT_REQ_KEY, {});
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});

            data.forEach((s) => {                
                let statusVal = (s.status || s.admissionStatus || 'Pending').trim();
                let statusBadgeClass = 'badge-warning';
                if (statusVal.toLowerCase() === 'approved' || statusVal.toLowerCase() === 'active') statusBadgeClass = 'badge-success';
                else if (statusVal.toLowerCase() === 'deactive' || statusVal.toLowerCase() === 'rejected') statusBadgeClass = 'badge-danger';

                let rawPhoto = s.photoData || s.photo || s.studentPhoto || s.image || s.img || '';
                let photoSrc = (rawPhoto && rawPhoto.trim() !== '') ? fixDriveImageUrl(rawPhoto) : 'https://via.placeholder.com/40/4a0011/ffffff?text=Pic';
                
                let roll = s.studentId || s.regId || s.roll;
                let sName = s.studentName || s.name || '';
                let bName = s.branchName || s.branch || s.branchCode || 'Main Branch';

                tableBody.innerHTML += `                    
                    <tr>                        
                        <td><strong>${roll}</strong></td>                        
                        <td><img src="${photoSrc}" class="student-thumb" onclick="openVerifyDetailsModal('${roll}')" onerror="this.src='https://via.placeholder.com/40/4a0011/ffffff?text=Pic'" title="Click to Verify Full Form Details"></td>
                        <td>${sName}</td>                        
                        <td>${bName}</td>                        
                        <td>${s.course}</td>                        
                        <td><span class="badge ${statusBadgeClass}">${statusVal}</span></td>                        
                        <td>                        
                            <div class="btn-action-group">
                                <button class="btn-action-sm btn-action-gold" onclick="openVerifyDetailsModal('${roll}')">Verify & Check</button>                            
                                <button class="btn-action-sm btn-action-blue" onclick="openEditStudentModal('${roll}')">Edit</button>                            
                                <button class="btn-action-sm btn-action-green" onclick="openFeeManagerModal('${roll}')">Fee</button>                            
                                <button class="btn-action-sm btn-action-red" onclick="deleteStudent('${roll}')">Delete</button>                        
                            </div>
                        </td>                        
                    </tr>                    
                `;                

                statusBody.innerHTML += `
                    <tr>
                        <td><img src="${photoSrc}" class="student-thumb" onclick="openVerifyDetailsModal('${roll}')" onerror="this.src='https://via.placeholder.com/40/4a0011/ffffff?text=Pic'" title="Click to Verify Full Form Details"></td>
                        <td><strong>${roll}</strong></td>
                        <td>${sName}</td>
                        <td>${bName}</td>
                        <td>${s.course}</td>
                        <td><span class="badge ${statusBadgeClass}">${statusVal}</span></td>
                        <td>
                            <div class="btn-action-group">
                                <button class="btn-action-sm btn-action-gold" onclick="openVerifyDetailsModal('${roll}')">Verify & Check</button>
                                <button class="btn-action-sm btn-burgundy" onclick="toggleStudentStatus('${roll}')">Status</button>
                                <button class="btn-action-sm btn-action-blue" onclick="openEditStudentModal('${roll}')">Edit</button>
                                <button class="btn-action-sm btn-action-red" onclick="deleteStudent('${roll}')">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;

                let mStatus = mReqsObj[roll] || "Not Requested";
                let studentMarksData = allMarks[roll];
                let marksText = studentMarksData ? "View / Edit Marks" : "No Marks Added";

                if(marksheetBody) {
                    marksheetBody.innerHTML += `
                        <tr>
                            <td><strong>${roll}</strong></td><td>${sName}</td><td>${s.course}</td><td>${bName}</td>
                            <td><span class="badge ${mStatus === 'Approved' ? 'badge-success' : 'badge-warning'}">${mStatus}</span></td>
                            <td><button class="btn-action-sm btn-action-blue" onclick="viewStudentMarksModal('${roll}')">${marksText}</button></td>
                            <td>
                                ${mStatus === 'Pending' ? `<button class="btn-action-sm btn-action-green" onclick="approveMarksheetRequest('${roll}')">Approve</button>` : `<span class="badge badge-success">${mStatus}</span>`}
                            </td>
                        </tr>
                    `;
                }

                let cStatus = cReqsObj[roll] || "Not Requested";
                if(certBody) {
                    certBody.innerHTML += `
                        <tr>
                            <td><strong>${roll}</strong></td><td>${sName}</td><td>${s.course}</td><td>${bName}</td>
                            <td><span class="badge ${cStatus === 'Approved' ? 'badge-success' : 'badge-warning'}">${cStatus}</span></td>
                            <td>
                                ${cStatus === 'Pending' ? `<button class="btn-action-sm btn-action-green" onclick="approveCertificateRequest('${roll}')">Approve</button>` : `<span class="badge badge-success">${cStatus}</span>`}
                            </td>
                        </tr>
                    `;
                }
            });            

            document.getElementById("countStudents").innerText = data.length;            
            document.getElementById("countApproved").innerText = data.filter(s => (s.status || '').toLowerCase() === 'approved' || (s.status || '').toLowerCase() === 'active').length;            
            document.getElementById("countPending").innerText = data.length - parseInt(document.getElementById("countApproved").innerText);            
        }

        function fixDriveImageUrl(url) {
            if (!url || typeof url !== 'string') return '';
            var match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
            if (match && match[1]) return "https://lh3.googleusercontent.com/d/" + match[1];
            return url;
        }

        function readStoredJSON(key, fallback) {
            try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch(e){ return fallback; }
        }

        function openVerifyDetailsModal(roll) {
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(!s) return;

            let rawPhoto = s.photoData || s.photo || s.studentPhoto || s.image || s.img || '';
            let photo = (rawPhoto && rawPhoto.trim() !== '') ? fixDriveImageUrl(rawPhoto) : 'https://via.placeholder.com/100';
            
            let rawAadhaar = s.aadhaarPhoto || s.idProof || s.aadharB64 || '';
            let aadhaarImg = (rawAadhaar && rawAadhaar.trim() !== '') ? fixDriveImageUrl(rawAadhaar) : 'https://via.placeholder.com/220?text=No+Aadhaar+Image';
            
            let rawEdu = s.eduPhoto || s.educationDoc || s.educationB64 || '';
            let eduImg = (rawEdu && rawEdu.trim() !== '') ? fixDriveImageUrl(rawEdu) : 'https://via.placeholder.com/220?text=No+Education+Image';

            let contentHTML = `
                <div style="display: flex; gap: 20px; align-items: flex-start;">
                    <div>
                        <img src="${photo}" style="width: 100px; height: 120px; object-fit: cover; border-radius: 6px; border: 2px solid #caa113;" onerror="this.src='https://via.placeholder.com/100'">
                        <p style="text-align: center; font-size: 0.75rem; margin-top: 4px; font-weight: bold;">Student Photo</p>
                    </div>
                    <div style="flex-grow: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                        <p><strong>Roll No:</strong> ${s.studentId || s.roll || '-'}</p>
                        <p><strong>Student Name:</strong> ${s.studentName || s.name || '-'}</p>
                        <p><strong>Father's Name:</strong> ${s.fatherName || '-'}</p>
                        <p><strong>Mother's Name:</strong> ${s.motherName || '-'}</p>
                        <p><strong>Course:</strong> ${s.course || '-'}</p>
                        <p><strong>Branch:</strong> ${s.branchName || s.branch || '-'}</p>
                        <p><strong>Mobile No:</strong> ${s.mobile || '-'}</p>
                        <p><strong>WhatsApp No:</strong> ${s.whatsapp || '-'}</p>
                        <p><strong>Email ID:</strong> ${s.email || '-'}</p>
                        <p><strong>Gender:</strong> ${s.gender || '-'}</p>
                        <p><strong>Date of Birth:</strong> ${s.dob || '-'}</p>
                        <p><strong>Date of Joining:</strong> ${s.doj || '-'}</p>
                        <p><strong>Category / Caste:</strong> ${s.category || '-'}</p>
                        <p><strong>Qualification:</strong> ${s.qualification || '-'}</p>
                        <p><strong>Address:</strong> ${s.address || '-'}</p>
                        <p><strong>Status:</strong> <span class="badge ${s.status === 'Approved' ? 'badge-success' : 'badge-warning'}">${s.status || 'Pending'}</span></p>
                    </div>
                </div>
                <hr style="margin: 15px 0; border: 0; border-top: 1px solid #e2e8f0;">
                <h4 style="color: #4a0011; margin-bottom: 10px; font-size: 0.95rem;">Attached Form Documents:</h4>
                <div style="display: flex; gap: 20px; justify-content: space-around; flex-wrap: wrap;">
                    <div style="text-align: center;">
                        <a href="${aadhaarImg}"   title="Click to open full image">
                            <img src="${aadhaarImg}" style="width: 220px; height: 130px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e0;" onerror="this.src='https://via.placeholder.com/220?text=No+Aadhaar+Image'">
                        </a>
                        <p style="font-size: 0.8rem; font-weight: 600; margin-top: 4px;">Aadhaar Card Photo (Click to View)</p>
                    </div>
                    <div style="text-align: center;">
                        <a href="${eduImg}"   title="Click to open full image">
                            <img src="${eduImg}" style="width: 220px; height: 130px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e0;" onerror="this.src='https://via.placeholder.com/220?text=No+Education+Image'">
                        </a>
                        <p style="font-size: 0.8rem; font-weight: 600; margin-top: 4px;">Education Photo (Click to View)</p>
                    </div>
                </div>
            `;

            document.getElementById("verifyDetailsContent").innerHTML = contentHTML;
            document.getElementById("modalDirectApproveBtn").setAttribute("onclick", `adminDirectApproveStudent('${roll}')`);
            document.getElementById("modalVerifyEditBtn").setAttribute("onclick", `closeModal('verifyDetailsModal'); openEditStudentModal('${roll}')`);
            openModal("verifyDetailsModal");
        }

        function adminDirectApproveStudent(roll) {
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(s) {
                s.status = "Approved";
                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsData));
                renderStudentsTable(studentsData);
                closeModal("verifyDetailsModal");
                alert("Student Successfully Approved!");
            }
        }

        let currentEditingMarksRoll = null;
        function viewStudentMarksModal(roll) {
            currentEditingMarksRoll = roll;
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});
            let mData = allMarks[roll];
            
            document.getElementById("marksModalTitle").innerText = "Marks Management for Roll: " + roll;
            let content = "";
            
            if(!mData) {
                content = `<p style="color:red; font-weight:bold;">No marks data found for this student. Please enter marks from branch portal first.</p>`;
            } else {
                content = `<table class="data-table"><thead><tr><th>Subject ID</th><th>Theory Obt</th><th>Practical Obt</th></tr></thead><tbody>`;
                for(let subId in mData) {
                    let m = mData[subId];
                    content += `<tr>
                        <td>Sub ID: ${subId}</td>
                        <td><input type="number" id="admTh_${subId}" value="${m.thObt || 0}" style="width:70px; padding:4px;"> / ${m.thMax || 75}</td>
                        <td><input type="number" id="admPr_${subId}" value="${m.prObt || 0}" style="width:70px; padding:4px;"> / ${m.prMax || 25}</td>
                    </tr>`;
                }
                content += `</tbody></table>`;
            }
            document.getElementById("marksModalContent").innerHTML = content;
            openModal("marksViewModal");
        }

        function saveAdminEditedMarks() {
            if(!currentEditingMarksRoll) return;
            let allMarks = readStoredJSON(MARKS_STORAGE_KEY, {});
            let mData = allMarks[currentEditingMarksRoll];
            if(mData) {
                for(let subId in mData) {
                    let thInput = document.getElementById(`admTh_${subId}`);
                    let prInput = document.getElementById(`admPr_${subId}`);
                    if(thInput) mData[subId].thObt = Number(thInput.value);
                    if(prInput) mData[subId].prObt = Number(prInput.value);
                }
                allMarks[currentEditingMarksRoll] = mData;
                localStorage.setItem(MARKS_STORAGE_KEY, JSON.stringify(allMarks));
                alert("Student Marks Updated Successfully!");
                closeModal("marksViewModal");
            }
        }

        function approveMarksheetRequest(roll) {
            let mReqsObj = readStoredJSON(MARKS_REQ_KEY, {});
            mReqsObj[roll] = "Approved";
            localStorage.setItem(MARKS_REQ_KEY, JSON.stringify(mReqsObj));
            alert("Marksheet Request Approved for " + roll);
            renderStudentsTable(studentsData);
        }

        function approveCertificateRequest(roll) {
            let cReqsObj = readStoredJSON(CERT_REQ_KEY, {});
            cReqsObj[roll] = "Approved";
            localStorage.setItem(CERT_REQ_KEY, JSON.stringify(cReqsObj));
            alert("Certificate Request Approved for " + roll);
            renderStudentsTable(studentsData);
        }

        function openEditStudentModal(roll) {
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(!s) return;
            document.getElementById("editStudentRoll").value = roll;
            document.getElementById("editStudentName").value = s.studentName || s.name || '';
            document.getElementById("editFatherName").value = s.fatherName || '';
            document.getElementById("editMotherName").value = s.motherName || '';
            document.getElementById("editCourse").value = s.course || '';
            document.getElementById("editAadhaar").value = s.aadhar || '';
            document.getElementById("editDob").value = (s.dob || '').split('T')[0];
            document.getElementById("editMobile").value = s.mobile || '';
            document.getElementById("editWhatsapp").value = s.whatsapp || '';
            document.getElementById("editDoj").value = (s.doj || '').split('T')[0];
            document.getElementById("editAddress").value = s.address || '';

            tempEditPhoto = s.photoData || s.photo || s.studentPhoto || "";
            tempEditAadhaar = s.aadhaarPhoto || s.idProof || "";
            tempEditEdu = s.eduPhoto || s.educationDoc || "";

            document.getElementById("editPhotoPreviewContainer").innerHTML = tempEditPhoto ? `<img src="${tempEditPhoto}" style="width:40px; height:50px; object-fit:cover; border-radius:4px;">` : "No Photo";
            document.getElementById("editAadhaarPreviewContainer").innerHTML = tempEditAadhaar ? `<a href="${tempEditAadhaar}"  >View Current Aadhaar</a>` : "No Aadhaar";
            document.getElementById("editEduPreviewContainer").innerHTML = tempEditEdu ? `<a href="${tempEditEdu}"  >View Current Education Doc</a>` : "No Education Doc";

            openModal("editStudentModal");
        }

        function previewEditImage(event) {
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
                    document.getElementById("editPhotoPreviewContainer").innerHTML = `<img src="${tempEditPhoto}" style="width:40px; height:50px; object-fit:cover; border-radius:4px;">`;
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }

        function previewEditDoc(event, docType) {
            var file = event.target.files[0];
            if(!file) return;
            var reader = new FileReader();
            reader.onload = function() {
                if(docType === 'aadhaar') tempEditAadhaar = reader.result;
                if(docType === 'edu') tempEditEdu = reader.result;
                let containerId = docType === 'aadhaar' ? "editAadhaarPreviewContainer" : "editEduPreviewContainer";
                document.getElementById(containerId).innerHTML = `<span style="color:green; font-weight:bold;">New file uploaded successfully!</span>`;
            };
            reader.readAsDataURL(file);
        }

        function saveEditedStudent() {
            let roll = document.getElementById("editStudentRoll").value;
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(s) {
                s.studentName = document.getElementById("editStudentName").value.toUpperCase();
                s.name = s.studentName;
                s.fatherName = document.getElementById("editFatherName").value.toUpperCase();
                s.motherName = document.getElementById("editMotherName").value.toUpperCase();
                s.course = document.getElementById("editCourse").value;
                s.aadhar = document.getElementById("editAadhaar").value;
                s.dob = document.getElementById("editDob").value;
                s.mobile = document.getElementById("editMobile").value;
                s.whatsapp = document.getElementById("editWhatsapp").value;
                s.doj = document.getElementById("editDoj").value;
                s.address = document.getElementById("editAddress").value.toUpperCase();
                
                if(tempEditPhoto) { s.photo = tempEditPhoto; s.photoData = tempEditPhoto; s.studentPhoto = tempEditPhoto; s.photoUrl = tempEditPhoto; }
                if(tempEditAadhaar) { s.aadhaarPhoto = tempEditAadhaar; s.idProof = tempEditAadhaar; s.aadharB64 = tempEditAadhaar; }
                if(tempEditEdu) { s.eduPhoto = tempEditEdu; s.educationDoc = tempEditEdu; s.educationB64 = tempEditEdu; }

                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsData));
                renderStudentsTable(studentsData);
                closeModal("editStudentModal");
                alert("Student Admission Details & Documents Updated Successfully!");
            }
        }

        function openFeeManagerModal(roll) {
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(!s) return;
            document.getElementById("feeStudentRoll").value = roll;
            document.getElementById("feeStudentNameDisp").value = s.studentName || s.name;
            document.getElementById("feeAdminTotal").value = s.totalFee || 7000;
            document.getElementById("feeAdminDiscount").value = s.discount || 0;
            document.getElementById("feeAdminPaid").value = s.paidFee || 0;
            openModal("feeManagerModal");
        }

        function saveAdminFeeDetails() {
            let roll = document.getElementById("feeStudentRoll").value;
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(s) {
                s.totalFee = Number(document.getElementById("feeAdminTotal").value);
                s.discount = Number(document.getElementById("feeAdminDiscount").value);
                s.paidFee = Number(document.getElementById("feeAdminPaid").value);
                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsData));
                renderStudentsTable(studentsData);
                closeModal("feeManagerModal");
                alert("Fee Structure Updated!");
            }
        }

        async function deleteStudent(roll) {
            if(confirm("Are you sure you want to delete student " + roll + "?")) {
                studentsData = studentsData.filter(s => (s.studentId || s.regId || s.roll) !== roll);
                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsData));
                renderStudentsTable(studentsData);

                try {
                    await fetch(SCRIPT_URL, {
                        method: 'POST',
                        body: JSON.stringify({ action: "deleteStudent", roll: roll })
                    });
                } catch(e) { console.log("Sheet sync error: ", e); }

                alert("Student deleted successfully from system & sheet!");
            }
        }

        // TOGGLE STUDENT STATUS (Active <-> Deactive) WITH DEACTIVE PROPAGATION
        function toggleStudentStatus(roll) {
            let s = studentsData.find(x => (x.studentId || x.regId || x.roll) === roll);
            if(s) {
                let currentStatus = (s.status || s.admissionStatus || 'Approved').trim().toLowerCase();
                if (currentStatus === 'deactive') {
                    s.status = 'Approved';
                    s.admissionStatus = 'Approved';
                } else {
                    s.status = 'Deactive';
                    s.admissionStatus = 'Deactive';
                }
                localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(studentsData));
                renderStudentsTable(studentsData);
                alert("Student status updated to: " + s.status);
            }
        }

        function renderCoursesTable() {
            let tbody = document.getElementById("courseTableBody");
            if(!tbody) return;
            tbody.innerHTML = "";

            coursesData.forEach((c, index) => {
                tbody.innerHTML += `
                    <tr>
                        <td><strong>${c.name}</strong></td>
                        <td>${c.duration}</td>
                        <td>₹ ${c.fee}</td>
                        <td>₹ ${c.discount}</td>
                        <td>${c.installment}</td>
                        <td><button class="btn-action-sm btn-action-blue" onclick="openEditCourseModal(${index})">Edit</button></td>
                    </tr>
                `;
            });
        }

        function openEditCourseModal(index) {
            let c = coursesData[index];
            if(!c) return;
            document.getElementById("editCourseIndex").value = index;
            document.getElementById("editCNameInput").value = c.name || '';
            document.getElementById("editCDurationInput").value = c.duration || '';
            document.getElementById("editCFeeInput").value = c.fee || 0;
            document.getElementById("editCDiscountInput").value = c.discount || 0;
            document.getElementById("editCInstallmentInput").value = c.installment || 'Yes';
            openModal("editCourseModal");
        }

        function saveEditedCourse() {
            let index = Number(document.getElementById("editCourseIndex").value);
            let c = coursesData[index];
            if(c) {
                c.name = document.getElementById("editCNameInput").value.trim().toUpperCase();
                c.duration = document.getElementById("editCDurationInput").value.trim();
                c.fee = Number(document.getElementById("editCFeeInput").value);
                c.discount = Number(document.getElementById("editCDiscountInput").value);
                c.installment = document.getElementById("editCInstallmentInput").value;

                localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(coursesData));
                renderCoursesTable();
                closeModal("editCourseModal");
                alert("Course details updated successfully!");
            }
        }

        function addNewCourse() {
            let name = document.getElementById("cNameInput").value.trim();
            let duration = document.getElementById("cDurationInput").value.trim();
            let fee = Number(document.getElementById("cFeeInput").value);
            let discount = Number(document.getElementById("cDiscountInput").value);
            let installment = document.getElementById("cInstallmentInput").value;

            if(!name || !fee) { alert("Fill Course Name and Fee!"); return; }

            coursesData.push({ name, duration, fee, discount, installment });
            localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(coursesData));
            renderCoursesTable();
            closeModal("addCourseModal");
            alert("New Course Added!");
        }

        function switchTab(viewId, element) {            
            document.querySelectorAll('.view-section').forEach(view => view.classList.remove('active-view'));            
            document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));            
            document.getElementById(viewId).classList.add('active-view');            
            if(element) element.classList.add('active');        
        }        

        function toggleDropdown(menuId, iconId) {            
            const menu = document.getElementById(menuId);            
            const icon = document.getElementById(iconId);            
            menu.classList.toggle('show');            
            if(icon) icon.style.transform = menu.classList.contains('show') ? 'rotate(180deg)' : 'rotate(0deg)';        
        }        

        function openModal(modalId) { document.getElementById(modalId).style.display = 'flex'; }        
        function closeModal(modalId) { 
            let modals = document.querySelectorAll('.modal-overlay');
            modals.forEach(m => m.style.display = 'none');
        }        

        function filterStudents() {
            let query = document.getElementById("globalSearch").value.toLowerCase();
            let statusQuery = document.getElementById("statusFilter").value;
            let branchQuery = document.getElementById("branchFilter").value;

            let filtered = studentsData.filter(s => {
                let sid = (s.studentId || s.regId || s.roll || "").toLowerCase();
                let sName = (s.studentName || s.name || "").toLowerCase();
                let bName = (s.branchName || s.branch || "").toLowerCase();
                let sStatus = (s.status || s.admissionStatus || "Pending").toLowerCase();

                let matchesQuery = sid.includes(query) || sName.includes(query) || bName.includes(query);
                
                let matchesStatus = true;
                if (statusQuery !== "ALL") {
                    if (statusQuery.toLowerCase() === "deactive") {
                        matchesStatus = sStatus === "deactive";
                    } else if (statusQuery.toLowerCase() === "approved") {
                        matchesStatus = sStatus === "approved" || sStatus === "active";
                    } else if (statusQuery.toLowerCase() === "pending") {
                        matchesStatus = sStatus === "pending";
                    }
                }

                let matchesBranch = (branchQuery === "ALL" || (s.branchCode || s.branchName || "") === branchQuery);

                return matchesQuery && matchesStatus && matchesBranch;
            });

            renderStudentsTable(filtered);
        }

        function initChart() {            
            const ctx = document.getElementById('enrollmentChart').getContext('2d');            
            new Chart(ctx, {                
                type: 'line',                
                data: {                    
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],                    
                    datasets: [{ label: 'Admissions', data: [12, 19, 15, 25, 22, 30, 28, 35], borderColor: '#4a0011', backgroundColor: 'rgba(74, 0, 17, 0.1)', fill: true, tension: 0.3 }]                
                },                
                options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }            
            });        
        }