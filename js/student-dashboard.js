const STUDENT_STORAGE_KEY = 'computaxStudents';
        const ADMISSION_STORAGE_KEY = 'computaxAdmissions';

        function readStoredJSON(key, fallbackValue) {
            try {
                return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallbackValue));
            } catch (error) {
                return fallbackValue;
            }
        }

        function normalizeStudentId(value) {
            return String(value || '').trim().toUpperCase();
        }

        function formatStudentDate(dateValue) {
            if (!dateValue) {
                return '-';
            }

            var isoMatch = String(dateValue).match(/^(\d{4})-(\d{2})-(\d{2})$/);

            if (!isoMatch) {
                return dateValue;
            }

            var date = new Date(
                Number(isoMatch[1]),
                Number(isoMatch[2]) - 1,
                Number(isoMatch[3])
            );

            return date.toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
        }

        function setElementText(id, value) {
            var element = document.getElementById(id);

            if (element) {
                element.innerText = value || '-';
            }
        }

        function findLoggedInStudent() {
            var studentSession =
                localStorage.getItem('studentSession') === 'true' &&
                localStorage.getItem('userRole') === 'student';

            if (!studentSession) {
                return null;
            }

            var currentStudent = readStoredJSON('currentStudent', null);
            var currentStudentId = normalizeStudentId(
                localStorage.getItem('currentStudentId') ||
                localStorage.getItem('studentID')
            );

            if (
                currentStudent &&
                normalizeStudentId(
                    currentStudent.studentId ||
                    currentStudent.studentCode ||
                    currentStudent.enrollmentNo
                ) === currentStudentId
            ) {
                return currentStudent;
            }

            var allStudents = [
                ...readStoredJSON(STUDENT_STORAGE_KEY, []),
                ...readStoredJSON(ADMISSION_STORAGE_KEY, [])
            ];

            return allStudents.find(function(student) {
                return normalizeStudentId(
                    student.studentId ||
                    student.studentCode ||
                    student.enrollmentNo
                ) === currentStudentId;
            }) || null;
        }

        function clearStudentSession() {
            [
                'studentSession',
                'currentStudent',
                'currentStudentId',
                'studentID',
                'userRole',
                'isLoggedIn'
            ].forEach(function(key) {
                localStorage.removeItem(key);
            });
        }

        function loadLoggedInStudent() {
            var student = findLoggedInStudent();

            if (!student) {
                alert('Student login session not found. Please log in again.');
                clearStudentSession();
                window.location.replace('home.html');
                return;
            }

            var studentId = normalizeStudentId(
                student.studentId ||
                student.studentCode ||
                student.enrollmentNo
            );

            var studentName =
                student.studentName ||
                [
                    student.firstName,
                    student.middleName,
                    student.lastName
                ].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() ||
                'Student';

            var fatherName = student.fatherName || '-';
            var motherName = student.motherName || '-';
            var dobDisplay = formatStudentDate(student.dob);
            var courseName = student.course || 'Not Assigned';
            var batchName = student.batch || 'Not Assigned';
            var mobileNumber = student.mobile || student.phone || '-';
            var branchName = student.branchName || 'CompuTax Academy';
            var branchAddress = student.branchAddress || '';
            var status = String(student.status || 'Active');
            var savedPhoto =
                student.photoData ||
                student.fileB64 ||
                localStorage.getItem('studentPhoto');

            setElementText('studentIdTag', studentId);
            setElementText('studentName', studentName);

            setElementText('dashboardCourse', courseName);
            setElementText('dashboardBatch', batchName);
            setElementText('dashboardDuration', student.courseDuration || 'As per course');
            setElementText(
                'dashboardStatus',
                status.toLowerCase() === 'approved' ? 'Active / Approved' : status
            );
            setElementText('dashboardFatherName', fatherName);
            setElementText('dashboardMotherName', motherName);
            setElementText('dashboardMobile', mobileNumber);
            setElementText('dashboardBranchName', branchName);

            setElementText('idCardStudentId', studentId);
            setElementText('idCardName', studentName);
            setElementText('idCardFatherName', fatherName);
            setElementText('idCardMotherName', motherName);
            setElementText('idCardDOB', dobDisplay);
            setElementText('idCardCourse', courseName);
            setElementText('idCardBranchName', branchName);
            setElementText('idCardBranchAddress', branchAddress);

            var photo = document.getElementById('idCardPhoto');

            if (savedPhoto) {
                photo.src = savedPhoto;
            }

            photo.onerror = function() {
                this.onerror = null;

                var fallbackSvg =
                    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">' +
                    '<rect width="200" height="200" fill="#f3e6e6"/>' +
                    '<circle cx="100" cy="72" r="38" fill="#a70000"/>' +
                    '<path d="M35 190c5-48 31-73 65-73s60 25 65 73" fill="#a70000"/>' +
                    '</svg>';

                this.src =
                    'data:image/svg+xml;charset=UTF-8,' +
                    encodeURIComponent(fallbackSvg);
            };

            document.title =
                studentName + ' - Student Dashboard | CompuTax Academy';
        }

        window.addEventListener('DOMContentLoaded', loadLoggedInStudent);

        function switchTab(event, tabId) {
            var contents = document.querySelectorAll('.tab-content');

            contents.forEach(function(content) {
                content.classList.remove('active');
            });

            var menuLinks = document.querySelectorAll('.sidebar-menu a');

            menuLinks.forEach(function(link) {
                link.classList.remove('active');
            });

            document.getElementById(tabId).classList.add('active');
            event.currentTarget.classList.add('active');
        }

        function logoutStudent() {
            if (confirm('Are you sure you want to log out?')) {
                clearStudentSession();
                window.location.replace('home.html');
            }
        }