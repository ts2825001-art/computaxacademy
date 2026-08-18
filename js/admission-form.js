const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxGQNY3tnxiTpDcvkt3zUgXEOKrxm9xrgtUeHdhCT90_wwmCbEG0AEnpvD-38X2Ba99/exec"; 
    const STUDENT_STORAGE_KEY = 'computaxStudents';     
    const BRANCH_STORAGE_KEY = 'computaxAcademyBranches';     
    let availableBranches = [];     
    let compressedPhotoBase64 = "";

    function previewImage(event) {         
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
                compressedPhotoBase64 = canvas.toDataURL("image/jpeg", 0.7);
                document.getElementById('photoPreview').innerHTML = '<img src="' + compressedPhotoBase64 + '">';
            };
            img.src = e.target.result;
        };         
        reader.readAsDataURL(file);     
    }     

    function readFileAsBase64(file) {         
        return new Promise((resolve) => {             
            if (!file) { resolve({ b64: "", name: "", type: "" }); return; }             
            var reader = new FileReader();             
            reader.onload = function() { resolve({ b64: reader.result, name: file.name, type: file.type }); };             
            reader.onerror = () => resolve({ b64: "", name: "", type: "" });             
            reader.readAsDataURL(file);         
        });     
    }     

    function readStoredJSON(key, fallbackValue) {         
        try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallbackValue)); } 
        catch (error) { return fallbackValue; }     
    }     

    function dobToPassword(dobValue) {         
        var match = String(dobValue || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);         
        return match ? match[3] + match[2] + match[1] : '';     
    }     

    function onBranchChange() {
        var branchSelect = document.getElementById('branchSelect');
        var selectedIndex = Number(branchSelect.value);
        var prefixSpan = document.getElementById('codePrefix');
        if (branchSelect.value !== '' && Number.isInteger(selectedIndex) && availableBranches[selectedIndex]) {
            var selectedBranch = availableBranches[selectedIndex];
            var branchName = selectedBranch.name || selectedBranch.branchName || 'B';
            var firstLetter = branchName.trim().charAt(0).toUpperCase();
            prefixSpan.textContent = 'CTA-' + firstLetter + '-';
        } else {
            prefixSpan.textContent = 'CTA-';
        }
    }

    async function loadBranchOptions() {         
        var branchSelect = document.getElementById('branchSelect');         
        branchSelect.innerHTML = '<option value="">Loading branches...</option>';         
        
        availableBranches = readStoredJSON(BRANCH_STORAGE_KEY, []);
        
        try {
            const response = await fetch(SCRIPT_URL);
            const result = await response.json();
            if (result.status === "success" && result.branches && result.branches.length > 0) {
                availableBranches = result.branches;
                localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(availableBranches));
            }
        } catch (err) {
            console.log("Using cached local branches");
        }

        branchSelect.innerHTML = '<option value="">Select Branch</option>';         
        availableBranches.forEach(function(branch, index) {             
            var option = document.createElement('option');             
            var branchName = branch.name || branch.branchName || 'Unnamed Branch';             
            var branchLocation = branch.location || branch.branchAddress || '';             
            var branchCode = branch.code || branch.branchCode || '';             
            option.value = String(index);             
            option.textContent = branchName + (branchCode ? ' - ' + branchCode : '') + (branchLocation ? ' - ' + branchLocation : '');             
            branchSelect.appendChild(option);         
        });         
    }     

    function getSelectedBranchDetails() {         
        var branchSelect = document.getElementById('branchSelect');         
        var selectedIndex = Number(branchSelect.value);         
        if (branchSelect.value === '' || !Number.isInteger(selectedIndex) || !availableBranches[selectedIndex]) return null;         
        return availableBranches[selectedIndex];     
    }     

    loadBranchOptions();     

    function saveStudentForLogin(studentRecord) {         
        var students = readStoredJSON(STUDENT_STORAGE_KEY, []);         
        var recordIndex = students.findIndex(function(student) {             
            return String(student.studentId || '').toUpperCase() === String(studentRecord.studentId || '').toUpperCase();         
        });         
        if (recordIndex >= 0) students[recordIndex] = { ...students[recordIndex], ...studentRecord };         
        else students.push(studentRecord);         
        try { localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(students)); } catch (e) {}     
    }     

    document.getElementById('admissionForm').addEventListener('submit', async function(e) {         
        e.preventDefault();                  
        var submitBtn = document.getElementById('submitBtn');         
        submitBtn.innerText = "Submitting...";         
        submitBtn.disabled = true; 

        try {             
            var selectedBranch = getSelectedBranchDetails();             
            if (!selectedBranch) {                 
                alert('Please select a branch from the list!');                 
                submitBtn.innerText = "Submit Form";                 
                submitBtn.disabled = false;                 
                return;             
            }             

            var rawCodeInput = document.getElementById('studentCode').value.trim().toUpperCase();             
            var prefixText = document.getElementById('codePrefix').textContent;             
            var fullStudentCode = prefixText + rawCodeInput.replace(/^(CTA-|CTA-[A-Z]-)/, '');             

            const photoData = await readFileAsBase64(document.getElementById('photoFile').files[0]);             
            const aadharData = await readFileAsBase64(document.getElementById('aadharFile').files[0]);             
            const educationData = await readFileAsBase64(document.getElementById('educationFile').files[0]);             

            var studentDOB = document.getElementById('dob').value;             
            var studentLoginPassword = dobToPassword(studentDOB);             
            var finalPhoto = compressedPhotoBase64 || photoData.b64;

            var fullStudentName = document.getElementById('studentName').value.trim().replace(/\s+/g, ' ').toUpperCase();             
            var fullFatherName = document.getElementById('fatherName').value.trim().replace(/\s+/g, ' ').toUpperCase();
            var fullMotherName = document.getElementById('motherName').value.trim().replace(/\s+/g, ' ').toUpperCase();
            var fullAddress = document.getElementById('address').value.trim().replace(/\s+/g, ' ').toUpperCase();

            var formData = {                 
                action: "addStudent",
                studentId: fullStudentCode,                 
                studentCode: fullStudentCode,                 
                enrollmentNo: fullStudentCode,                 
                studentPassword: studentLoginPassword,                 
                studentName: fullStudentName,                 
                name: fullStudentName, 
                status: 'approved',                 
                admissionStatus: 'approved',                 
                loginEnabled: true,                 
                branchCode: selectedBranch.code || selectedBranch.branchCode || '',                 
                branchName: selectedBranch.name || selectedBranch.branchName || 'CompuTax Academy',                 
                branchAddress: selectedBranch.location || selectedBranch.branchAddress || '',                 
                photo: finalPhoto,            
                studentPhoto: finalPhoto,     
                photoUrl: finalPhoto,         
                photoData: finalPhoto,        
                fatherName: fullFatherName,                 
                motherName: fullMotherName,                 
                aadhar: document.getElementById('aadhar').value,                 
                dob: studentDOB,                 
                mobile: document.getElementById('mobile').value,                 
                course: document.getElementById('course').value,                 
                whatsapp: document.getElementById('whatsapp').value,                 
                address: fullAddress,                 
                doj: document.getElementById('doj').value,
                aadharB64: aadharData.b64,
                educationB64: educationData.b64
            };             

            await fetch(SCRIPT_URL, {                 
                method: 'POST',                 
                mode: 'no-cors',                 
                cache: 'no-cache',                 
                headers: { 'Content-Type': 'application/json' },                 
                body: JSON.stringify(formData)             
            });             

            saveStudentForLogin(formData);             
            alert('Admission Form Successfully Submitted!\n\nStudent Login ID: ' + fullStudentCode + '\nPassword (DOB): ' + studentLoginPassword);             
            document.getElementById('admissionForm').reset();             
            document.getElementById('photoPreview').innerHTML = "Passport Size<br>Photo Here";             
            document.getElementById('codePrefix').textContent = "CTA-";
            compressedPhotoBase64 = "";
            loadBranchOptions();         
        } catch (error) {             
            console.error('Error!', error);             
            alert('Error submitting form!');         
        } finally {             
            submitBtn.innerText = "Submit Form";             
            submitBtn.disabled = false;         
        }     
    });