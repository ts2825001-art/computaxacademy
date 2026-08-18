const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyA0CiDwMeFgEg72rZHChAdx32n78Q2GuJ-wDPRJZ2HEkDDmyDLM25j5q8Z4-p2gCew/exec";

        const courses = [             
            { name: 'ADCA', duration: '12 Months', level: 'Beginner to Advanced', description: 'Computer fundamentals, MS Office, internet, accounting basics and practical office work.' },             
            { name: 'DCA', duration: '6 Months', level: 'Beginner', description: 'Computer basics, Windows, Word, Excel, PowerPoint, internet and essential digital skills.' },             
            { name: 'CCC', duration: '3 Months', level: 'Beginner', description: 'Basic computer concepts, digital payments, internet, email and office productivity.' },             
            { name: 'Tally Prime', duration: '3-6 Months', level: 'Job Oriented', description: 'Company creation, vouchers, inventory, payroll, GST and financial reports in Tally Prime.' },             
            { name: 'GST', duration: '2-3 Months', level: 'Job Oriented', description: 'GST concepts, registration, invoices, return basics and practical accounting workflow.' },             
            { name: 'Income Tax (ITR)', duration: '2-3 Months', level: 'Professional', description: 'Income tax fundamentals, deductions, computation and practical ITR filing concepts.' },             
            { name: 'Advanced Excel', duration: '2-4 Months', level: 'Intermediate', description: 'Functions, lookup formulas, pivot tables, charts, dashboards and data handling.' },             
            { name: 'MS Office', duration: '3 Months', level: 'Beginner', description: 'Word, Excel, PowerPoint and practical documentation for school, office and business.' },             
            { name: 'Accounting', duration: '3-6 Months', level: 'Job Oriented', description: 'Accounting principles, journal, ledger, trial balance and final accounts.' },             
            { name: 'Typing', duration: 'Flexible', level: 'Practice Based', description: 'English and Hindi typing practice, speed building, accuracy and keyboard techniques.' }         
        ];         
        
        function openModal(id) {             
            const modal = document.getElementById(id);             
            if (!modal) return;             
            modal.classList.add('active');             
            document.body.style.overflow = 'hidden';             
            const focusTarget = modal.querySelector('input, select, button, [href]');             
            window.setTimeout(() => focusTarget && focusTarget.focus(), 80);         
        }         
        
        function closeModal(id) {             
            const modal = document.getElementById(id);             
            if (!modal) return;             
            modal.classList.remove('active');             
            if (!document.querySelector('.modal-overlay.active')) document.body.style.overflow = '';         
        }         
        
        function openAdmissionForm() {             
            window.open('admission-form.html', '_blank', 'noopener');         
        }         
        
        function renderCourseDetails(selectedCourse = '') {             
            const grid = document.getElementById('courseDetailGrid');             
            grid.innerHTML = courses.map(course => `                 
                <article class="course-detail-card ${course.name === selectedCourse ? 'selected' : ''}" data-course="${course.name}">                     
                    <h4>${course.name}</h4>                     
                    <p>${course.description}</p>                     
                    <div class="course-meta"><span>${course.duration}</span><span>${course.level}</span></div>                     
                    <button type="button" onclick="openAdmissionForm()">Apply for this course</button>                 
                </article>             
            `).join('');         
        }         
        
        function openCoursesModal(selectedCourse = '') {             
            renderCourseDetails(selectedCourse);             
            openModal('coursesModal');             
            if (selectedCourse) {                 
                window.setTimeout(() => {                     
                    const selectedCard = document.querySelector('.course-detail-card.selected');                     
                    selectedCard && selectedCard.scrollIntoView({ block: 'center', behavior: 'smooth' });                 
                }, 120);             
            }         
        }         
        
        document.querySelectorAll('.modal-overlay').forEach(modal => {             
            modal.addEventListener('mousedown', event => {                 
                if (event.target === modal) closeModal(modal.id);             
            });         
        });         
        
        document.addEventListener('keydown', event => {             
            if (event.key === 'Escape') {                 
                const activeModal = document.querySelector('.modal-overlay.active');                 
                if (activeModal) closeModal(activeModal.id);             
            }         
        });         
        
        function readJSONStorage(key, fallbackValue) {             
            try {                 
                return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallbackValue));             
            } catch (error) {                 
                return fallbackValue;             
            }         
        }         
        
        function cleanStudentId(value) {             
            let clean = String(value || '').trim().toUpperCase();
            clean = clean.replace(/^CTA-/, '').replace(/[^A-Z0-9-]/g, '');
            return clean;
        }         
        
        function dobToStudentPassword(dobValue) {             
            const raw = String(dobValue || '').trim();             
            const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);             
            if (isoMatch) {                 
                return isoMatch[3] + isoMatch[2] + isoMatch[1];             
            }             
            const displayMatch = raw.match(/^(\d{2})[\/-](\d{2})[\/-](\d{4})$/);             
            if (displayMatch) {                 
                return displayMatch[1] + displayMatch[2] + displayMatch[3];             
            }             
            return raw.replace(/\D/g, '');         
        }         
        
        function getStudentRecords() {             
            const directStudents = readJSONStorage('computaxStudents', []);             
            const admissionStudents = readJSONStorage('computaxAdmissions', []);             
            const combined = [...directStudents, ...admissionStudents];             
            const uniqueStudents = new Map();             
            combined.forEach(student => {                 
                const id = cleanStudentId(                     
                    student.studentId ||                     
                    student.studentCode ||                     
                    student.enrollmentNo                 
                );                 
                if (id) {                     
                    uniqueStudents.set(id, student);                 
                }             
            });             
            return Array.from(uniqueStudents.values());         
        }         
        
        async function syncDataFromSheet() {
            try {
                const response = await fetch(SCRIPT_URL);
                const result = await response.json();
                if (result.status === "success") {
                    if (result.branches) {
                        localStorage.setItem('computaxAcademyBranches', JSON.stringify(result.branches));
                    }
                    if (result.students) {
                        localStorage.setItem('computaxStudents', JSON.stringify(result.students));
                    }
                }
                return result;
            } catch (err) {
                console.error("Auto Sync Error:", err);
                return null;
            }
        }
        window.addEventListener('DOMContentLoaded', syncDataFromSheet);

        async function handleStudentLogin() {             
            const btn = document.getElementById('studentLoginBtn');
            btn.innerText = "VERIFYING...";
            btn.disabled = true;

            await syncDataFromSheet();

            const rawInput = document.getElementById('studentCodeInput').value;
            const enteredId = cleanStudentId(rawInput);             
            const enteredPassword = document                 
                .getElementById('studentPassInput')                 
                .value                 
                .trim()                 
                .replace(/\D/g, '');             

            if (!enteredId || !enteredPassword) {                 
                alert('Enrollment Number and DOB Password are required!');                 
                btn.innerText = "LOGIN";
                btn.disabled = false;
                return;             
            }             
            if (enteredPassword.length !== 8) {                 
                alert('DOB Password must be 8 digits in DDMMYYYY format!');                 
                btn.innerText = "LOGIN";
                btn.disabled = false;
                return;             
            }             

            const students = getStudentRecords();
            const student = students.find(item => {                 
                const storedId = cleanStudentId(                     
                    item.studentId ||                     
                    item.studentCode ||                     
                    item.enrollmentNo                 
                );                 
                const dobPassword = dobToStudentPassword(item.dob);                 
                const storedPassword = String(item.studentPassword || '').replace(/\D/g, '');                 
                const correctPassword = dobPassword || storedPassword;                 
                
                return (storedId === enteredId || storedId.endsWith(enteredId) || enteredId.endsWith(storedId)) 
                        && correctPassword === enteredPassword;             
            });             

            if (!student) {                 
                alert('Not Verified: Incorrect Enrollment Number or DOB Password!');                 
                btn.innerText = "LOGIN";
                btn.disabled = false;
                return;             
            }             

            // STATUS CHECK CONDITION (Branch Verification Logic)
            const status = String(                 
                student.status ||                 
                student.admissionStatus ||                 
                'pending'             
            ).trim().toLowerCase();             

            if (status === 'rejected') {                 
                alert('Not Verified: Your admission application has been rejected.');                 
                btn.innerText = "LOGIN";
                btn.disabled = false;
                return;             
            }             

            if (status !== 'approved' && status !== 'active') {                 
                const branchName = student.branchName || student.branch || 'Aapki Branch';
                alert(`Not Verified: Your admission has not been approved by ${branchName} yet. Please get approval from your branch.`);                 
                btn.innerText = "LOGIN";
                btn.disabled = false;
                return;             
            }             

            const normalizedStudent = {                 
                ...student,                 
                studentId: student.studentId || student.enrollmentNo || ('CTA-' + enteredId)
            };             
            localStorage.setItem('userRole', 'student');             
            localStorage.setItem('isLoggedIn', 'true');             
            localStorage.setItem('studentSession', 'true');             
            localStorage.setItem('currentStudentId', normalizedStudent.studentId);             
            localStorage.setItem('studentID', normalizedStudent.studentId);             
            localStorage.setItem('currentStudent', JSON.stringify(normalizedStudent));             
            
            document.getElementById('studentCodeInput').value = '';             
            document.getElementById('studentPassInput').value = '';             
            window.location.href = './student-dashboard.html';         
        }         


// Register the Service Worker for 404 routing protection
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js').then(function(reg) {
            console.log('404 Routing protected. Scope:', reg.scope);
        }).catch(function(err) {
            console.error('Routing failed:', err);
        });
    });
}