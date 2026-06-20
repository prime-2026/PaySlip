// Configuration
const API_BASE_URL = "http://localhost:4000/api";
let employees = [];
let selectedEmployee = null;

// ======================
// AUTHENTICATION FUNCTIONS
// ======================

function login() {
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value.trim();
    
    if (user === "admin" && pass === "admin123") {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('dashboardPage').style.display = 'block';
        localStorage.setItem('isLoggedIn', 'true');
        loadEmployees();
        updateStats();
    } else {
        document.getElementById('loginError').innerText = "Invalid credentials!";
        document.getElementById('loginError').classList.add('fade-in');
    }
}

function logout() {
    localStorage.removeItem('isLoggedIn');
    document.getElementById('dashboardPage').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('loginError').innerText = '';
}

// Check login status on page load
document.addEventListener('DOMContentLoaded', () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn === 'true') {
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('dashboardPage').style.display = 'block';
        loadEmployees();
        updateStats();
    }
});

// ======================
// UI FUNCTIONS
// ======================

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
}

function showSection(section) {
    document.getElementById('payslipSection').style.display = section === 'payslipSection' ? 'block' : 'none';
    document.getElementById('attendanceSection').style.display = section === 'attendanceSection' ? 'block' : 'none';
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');
}

function showLoader(show) {
    document.getElementById('loader').style.display = show ? 'block' : 'none';
}

function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-bg-${type} border-0 fade show`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

// ======================
// EMPLOYEE DATA FUNCTIONS
// ======================

async function loadEmployees() {
    try {
        showLoader(true);

        const response = await fetch("http://localhost:4000/api/employees");

        if (!response.ok) {
            throw new Error("Server error");
        }

        const result = await response.json();
        console.log("API result:", result);

        // ✅ IMPORTANT FIX
        employees = result.data;   // NOT result

        renderTable(employees);
        updateStats();

    } catch (error) {
        console.error("❌ Error loading employees:", error);
        showToast("Failed to load employees. Please check server connection.", "danger");
    } finally {
        showLoader(false);
    }
}



function refreshData() {
    loadEmployees();
    showToast('Data refreshed successfully', 'success');
}

function renderTable(data) {
    const tbody = document.getElementById('employee-table');
    const emptyState = document.getElementById('emptyState');
    
    if (!data || data.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    tbody.innerHTML = data.map(emp => `
        <tr>
            <td>${emp.name || 'N/A'}</td>
            <td>${emp.email || 'N/A'}</td>
            <td>${emp.phone || 'N/A'}</td>
            <td>${emp.designation || 'N/A'}</td>
            <td class="fw-bold">₹ ${formatNumber(emp.net_pay || 0)}</td>
            <td>
                <div class="btn-group btn-group-sm" role="group">
                    <button class="btn btn-outline-primary" onclick='downloadPayslip(${JSON.stringify(emp)})' 
                            title="Download PDF">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="btn btn-outline-info" onclick='viewEmployee(${JSON.stringify(emp)})' 
                            title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-outline-warning" onclick='sendPayslipToEmployee(${JSON.stringify(emp)})' 
                            title="Send Email">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function searchEmployee() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    
    if (!searchTerm) {
        renderTable(employees);
        return;
    }
    
    const filtered = employees.filter(emp => 
        (emp.name && emp.name.toLowerCase().includes(searchTerm)) ||
        (emp.email && emp.email.toLowerCase().includes(searchTerm)) ||
        (emp.emp_id && emp.emp_id.toLowerCase().includes(searchTerm)) ||
        (emp.designation && emp.designation.toLowerCase().includes(searchTerm))
    );
    
    renderTable(filtered);
}

// ======================
// PAYSLIP FUNCTIONS
// ======================

function viewEmployee(emp) {
    selectedEmployee = emp;
    document.getElementById('modalName').innerText = `${emp.name} - Payslip`;
    document.getElementById('payslip-content').innerHTML = generatePayslipHTML(emp);
    
    const modal = new bootstrap.Modal(document.getElementById('employeeModal'));
    modal.show();
}

function generatePayslipHTML(emp) {
  return `
  <html>
  <head>
    <style>
      body {
        font-family: Arial, sans-serif;
        padding: 30px;
        color: #333;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 2px solid #000;
        padding-bottom: 10px;
      }
      .company {
        text-align: right;
      }
      .title {
        text-align: center;
        margin: 20px 0;
        font-size: 20px;
        font-weight: bold;
        border: 1px solid #000;
        padding: 8px;
        background: #f2f2f2;
      }
      .info-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 10px;
      }
      .info-table td {
        border: 1px solid #000;
        padding: 6px;
        font-size: 13px;
      }
      .salary-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
      }
      .salary-table th, .salary-table td {
        border: 1px solid #000;
        padding: 8px;
        font-size: 13px;
      }
      .salary-table th {
        background: #eaeaea;
      }
      .netpay {
        margin-top: 20px;
        font-size: 18px;
        font-weight: bold;
        text-align: center;
        border: 2px solid #000;
        padding: 10px;
        background: #f9f9f9;
      }
      .footer {
        margin-top: 30px;
        font-size: 12px;
        text-align: center;
      }
    </style>
  </head>
  <body>

    <div class="header">
      <div>
        <img src="https://www.primeedge.in/images/logo.png" height="60"/><br/>
        <p>ISO 9001:2015 Certified</p>
      </div>
      <div class="company">
        <strong>PRIME EDGE INFO SOLUTIONS PVT LTD</strong><br/>
        No.112, 2nd Floor, Mount Road, Guindy,<br/>
        Chennai - 600032
      </div>
    </div>

    <div class="title">
      Pay Slip for the Month of ${emp.month || "N/A"}
    </div>

    <table class="info-table">
  <tr>
    <td><b>Employee ID</b></td>
    <td>${emp.emp_id || ""}</td>
    <td><b>Bank A/C Number</b></td>
    <td>${emp.bank_ac || ""}</td>
  </tr>

  <tr>
    <td><b>Employee Name</b></td>
    <td>${emp.name || ""}</td>
    <td><b>Days in Month</b></td>
    <td>${emp.days_in_month || 0}</td>
  </tr>

  <tr>
    <td><b>Designation</b></td>
    <td>${emp.designation || ""}</td>
    <td><b>Working Days</b></td>
    <td>${emp.work_days || 0}</td>
  </tr>

  <tr>
    <td><b>Date of Joining</b></td>
    <td>${emp.doj || ""}</td>
    <td><b>Loss of Pay</b></td>
    <td>${emp.lop || 0}</td>
  </tr>

  <tr>
    <td><b>ESI Number</b></td>
    <td>${emp.esino || ""}</td>
    <td><b>PF Number</b></td>
    <td>${emp.pfno || ""}</td>
  </tr>
</table>

    <table class="salary-table">
      <tr>
        <th colspan="2">EARNINGS</th>
        <th colspan="2">DEDUCTIONS</th>
      </tr>
      <tr>
        <td>Basic Salary</td>
        <td>₹ ${formatNumber(emp.basic_salary || 0)}</td>
        <td>PF Amount</td>
        <td>₹ ${formatNumber(emp.pf || 0)}</td>
      </tr>
      <tr>
        <td>House Rent Allowance</td>
        <td>₹ ${formatNumber(emp.hra || 0)}</td>
        <td>Profession Tax</td>
        <td>₹ ${formatNumber(emp.pt || 0)}</td>
      </tr>
      <tr>
        <td>Medical Reimbursement</td>
        <td>₹ ${formatNumber(emp.medical || 0)}</td>
        <td>ESI Amount</td>
        <td>₹ ${formatNumber(emp.esi || 0)}</td>
      </tr>
      <tr>
        <td>Special Allowance</td>
        <td>₹ ${formatNumber(emp.special || 0)}</td>
        <td>Leave Deduction</td>
        <td>₹ ${formatNumber(emp.leave_deduction || 0)}</td>
      </tr>
      <tr>
        <td>Transport Allowance</td>
        <td>₹ ${formatNumber(emp.transport || 0)}</td>
        <td>No Work Report Deduction</td>
        <td>₹ ${formatNumber(emp.no_work_report_deduction || 0)}</td>
      </tr>
       <tr>
        <th>Gross Pay</th>
<th>
₹ ${formatNumber(
  (emp.basic_salary || 0) +
  (emp.hra || 0) +
  (emp.medical || 0) +
  (emp.special || 0) +
  (emp.transport || 0) 
//   (emp.ov || 0)
)}
</th>

        <th>Total Deduction</th>
        <th>₹ ${formatNumber(emp.total_deductions || 0)}</th>
      </tr>
      <tr>
  <td>Over Time / Incentive</td>
  <td>₹ ${formatNumber(emp.ov || 0)}</td>
  <td></td>
  <td></td>
</tr>

     
    </table>

    <div class="netpay">
      NET PAY : ₹ ${formatNumber(emp.net_pay || 0)}
    </div>

    <div class="footer">
      <b>** This is a system generated payslip. No signature required **</b>
    </div>

  </body>
  </html>
  `;
}


function downloadPayslip(emp) {
    viewEmployee(emp);
    setTimeout(() => downloadPDF(), 500);
}

function downloadPDF() {
    const element = document.getElementById('payslip-content');
    if (!element) {
        showToast('No payslip content to download', 'warning');
        return;
    }
    
    const options = {
        margin: [10, 10, 10, 10],
        filename: `payslip-${selectedEmployee?.name || 'employee'}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    html2pdf().set(options).from(element).save();
}

// ======================
// EMAIL FUNCTIONS
// ======================

async function sendPayslipToEmployee(emp) {
    if (!emp.email) {
        showToast('Employee email is required', 'warning');
        return;
    }
    
    if (!confirm(`Send payslip to ${emp.email}?`)) {
        return;
    }
    
    try {
        const html = generatePayslipHTML(emp);
        
        const response = await fetch(`${API_BASE_URL}/send-payslip`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: emp.email,
                subject: `Payslip - ${emp.month || 'N/A'}`,
                html: html
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast(`Payslip sent to ${emp.email}`, 'success');
        } else {
            showToast(result.error || 'Failed to send email', 'danger');
        }
    } catch (error) {
        console.error('❌ Error sending email:', error);
        showToast('Failed to send email. Check server connection.', 'danger');
    }
}

async function sendAllPayslips() {
    if (!employees || employees.length === 0) {
        showToast('No employees found', 'warning');
        return;
    }

    if (!confirm(`Send payslips to all ${employees.length} employees?`)) return;

    const sendAllBtn = document.getElementById('sendAllBtn');
    const originalText = sendAllBtn.innerHTML;
    sendAllBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i> Sending...';
    sendAllBtn.disabled = true;

    let successCount = 0;
    let failCount = 0;

    try {
        for (let emp of employees) {
            if (!emp.email) continue;

            const response = await fetch(`${API_BASE_URL}/send-payslip`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: emp.email,
                    subject: `Payslip - ${emp.month || 'N/A'}`,
                    html: generatePayslipHTML(emp)
                })
            });

            if (response.ok) {
                successCount++;
            } else {
                failCount++;
            }
        }

        showToast(`Sent: ${successCount}, Failed: ${failCount}`, 'success');

    } catch (error) {
        console.error("❌ Bulk send error:", error);
        showToast("Failed to send bulk emails", "danger");
    } finally {
        sendAllBtn.innerHTML = originalText;
        sendAllBtn.disabled = false;
    }
}


// ======================
// CSV IMPORT/EXPORT FUNCTIONS
// ======================

function exportCSV() {
    if (employees.length === 0) {
        showToast('No data to export', 'warning');
        return;
    }
    
    try {
        // Define the columns to export
        const columns = [
            'emp_id', 'name', 'email', 'phone', 'designation',
            'doj', 'bank_ac', 'month', 'days_in_month', 'work_days',
            'lop', 'pfno', 'esino', 'basic_salary', 'hra',
            'medical', 'special', 'transport', 'pf', 'pt',
            'esi', 'no_work_report_deduction', 'leave_deduction',
            'gross', 'total_deductions', 'net_pay', 'ov'
        ];
        
        // Create header row
        const header = columns.join(',');
        
        // Create data rows
        const rows = employees.map(emp => {
            return columns.map(col => {
                let value = emp[col];
                
                // Handle special cases
                if (value === null || value === undefined) value = '';
                if (typeof value === 'string' && value.includes(',')) {
                    value = `"${value}"`;
                }
                
                return value;
            }).join(',');
        });
        
        const csvContent = [header, ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `employees_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        showToast('CSV exported successfully', 'success');
    } catch (error) {
        console.error('❌ Export error:', error);
        showToast('Failed to export CSV', 'danger');
    }
}

async function importCSV(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.name.toLowerCase().endsWith('.csv')) {
        showToast('Please select a CSV file', 'warning');
        return;
    }
    
    try {
        showLoader(true);
        
        console.log('📁 Processing file:', file.name);
        
        // Read file as text
        const text = await readFileAsText(file);
        console.log('File content preview:', text.substring(0, 500));
        
        // Parse CSV
        const data = parseCSV(text);
        
        if (data.length === 0) {
            showToast('CSV file is empty or could not be parsed', 'warning');
            return;
        }
        
        console.log(`✅ Parsed ${data.length} records`);
        console.log('Data to send:', data);
        
        // Show confirmation with data preview
        const confirmImport = confirm(
            `Found ${data.length} employees to import:\n\n` +
            `First employee: ${data[0].name || 'N/A'}\n` +
            `Email: ${data[0].email || 'N/A'}\n` +
            `Net Pay: ₹${data[0].net_pay || 0}\n\n` +
            'Do you want to import these employees?'
        );
        
        if (!confirmImport) {
            showToast('Import cancelled', 'info');
            return;
        }
        
        // Send to backend
        console.log('Sending to backend...');
        const response = await fetch(`${API_BASE_URL}/employees`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(data)
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Server error response:', errorText);
            throw new Error(`Server responded with ${response.status}: ${errorText}`);
        }
        
        const result = await response.json();
        console.log('Server response:', result);
        
        showToast(`✅ Successfully imported ${result.count || data.length} employees`, 'success');
        await loadEmployees(); // Refresh the data
        
    } catch (error) {
        console.error('❌ Import error:', error);
        showToast(`Failed to import CSV: ${error.message}`, 'danger');
        
        // Try to get more details
        try {
            // Test if backend is reachable
            const healthCheck = await fetch(`${API_BASE_URL}/health`);
            console.log('Health check status:', healthCheck.status);
        } catch (healthError) {
            console.error('Backend not reachable:', healthError);
            showToast('Backend server is not running. Start it with: npm run dev', 'danger');
        }
    } finally {
        showLoader(false);
        // Reset file input
        event.target.value = '';
    }
}

function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => {
            console.error('File read error:', e.target.error);
            reject(new Error(`File read error: ${e.target.error}`));
        };
        
        // Try to read with UTF-8 encoding
        reader.readAsText(file, 'UTF-8');
    });
}
function parseCSV(text) {
    console.log('Starting CSV parsing...');
    
    // Normalize line endings and detect separator
    const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = normalized.split('\n').filter(line => line.trim() !== '');
    
    if (lines.length === 0) {
        console.log('No lines found in CSV');
        return [];
    }
    
    console.log(`Found ${lines.length} lines`);
    console.log('First line:', lines[0]);
    
    // Check if it's tab-separated (your format)
    const firstLine = lines[0];
    const isTabSeparated = firstLine.includes('\t') && !firstLine.includes(',');
    
    const separator = isTabSeparated ? '\t' : ',';
    console.log(`Using separator: ${separator === '\t' ? 'TAB' : 'COMMA'}`);
    
    // Parse headers
    const headers = firstLine.split(separator).map(h => 
        h.trim().replace(/^["']|["']$/g, '').toLowerCase().replace(/\s+/g, '_')
    );
    console.log('Headers:', headers);
    
    // Parse data rows
    const data = lines.slice(1).map((line, index) => {
        // For tab-separated, just split by tabs
        const values = line.split(separator);
        console.log(`Line ${index + 1} values:`, values);
        
        const obj = {};
        
        headers.forEach((header, i) => {
            let value = values[i] || '';
            value = value.trim().replace(/^["']|["']$/g, '');
            
            // Skip if header doesn't exist
            if (!header || header === '') return;
            
            // Handle empty values
            if (value === '' || value === 'NIL' || value === 'NULL' || value === 'null') {
                obj[header] = null;
            }
            // Try to parse numbers (skip for text fields)
            else if (!isNaN(value) && value.trim() !== '' && 
                    !['name', 'designation', 'doj', 'bank_ac', 'month', 'lop', 'pfno', 'esino', 'emp_id', 'email', 'phone'].includes(header)) {
                const num = parseFloat(value);
                obj[header] = isNaN(num) ? value : num;
            }
            else {
                obj[header] = value;
            }
        });
        
        // Log what we parsed
        console.log(`Parsed row ${index + 1}:`, obj);
        return obj;
    }).filter(obj => Object.keys(obj).length > 0); // Remove empty objects
    
    console.log(`Successfully parsed ${data.length} records`);
    console.log('First parsed record:', data[0]);
    return data;
}

function diagnoseCSV() {
    const testData = `emp_id	name	email	phone	designation	doj	bank_ac	month	days_in_month	work_days	lop	pfno	esino	basic_salary	hra	medical	special	transport	pf	pt	esi	no_work_report_deduction	leave_deduction	gross	total_deductions	net_pay	ov
PEIS001	Adaikalraj S	raj@gmail.com	9999999999	Full Stack Developer	01.01.2023	XXXX1234	Jul-25	31	28	NIL	PF123456	ESI789012	15000	5000	2000	3000	1000	1800	200	0	0	0	26000	2000	24000	566`;
    
    console.log('Diagnosing CSV parsing...');
    console.log('Test data:', testData);
    
    const result = parseCSV(testData);
    console.log('Parsing result:', result);
    
    alert(`Diagnostic complete:\nParsed ${result.length} records\nFirst record name: ${result[0]?.name || 'N/A'}`);
}
// ======================
// HELPER FUNCTIONS
// ======================

function formatNumber(num) {
    return Number(num).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function updateStats() {
    // Update total employees
    document.getElementById('totalEmployees').textContent = employees.length;
    
    // Calculate total salary
    const totalSalary = employees.reduce((sum, emp) => sum + (emp.net_pay || 0), 0);
    document.getElementById('totalSalary').textContent = '₹ ' + formatNumber(totalSalary);
    
    // Update current month (from first employee or current date)
    if (employees.length > 0 && employees[0].month) {
        document.getElementById('currentMonth').textContent = employees[0].month;
    } else {
        const now = new Date();
        document.getElementById('currentMonth').textContent = 
            now.toLocaleString('default', { month: 'long', year: 'numeric' });
    }
    
    // Update payslips sent (placeholder - you might want to track this)
    document.getElementById('payslipsSent').textContent = employees.length;
}

// Initialize dark mode from localStorage
document.addEventListener('DOMContentLoaded', () => {
    const darkMode = localStorage.getItem('darkMode');
    if (darkMode === 'true') {
        document.body.classList.add('dark-mode');
    }
});

async function testImport() {
    // Test data matching your CSV format
    const testCSV = `emp_id	name	email	phone	designation	doj	bank_ac	month	days_in_month	work_days	lop	pfno	esino	basic_salary	hra	medical	special	transport	pf	pt	esi	no_work_report_deduction	leave_deduction	gross	total_deductions	net_pay	ov
PEIS001	Adaikalraj S	raj@gmail.com	9999999999	Full Stack Developer	01.01.2023	XXXX1234	Jul-25	31	28	NIL	PF123456	ESI789012	15000	5000	2000	3000	1000	1800	200	0	0	0	26000	2000	24000	566`;
    
    console.log('🧪 Testing CSV import...');
    
    // Test parsing
    const parsed = parseCSV(testCSV);
    console.log('Parsed data:', parsed);
    
    if (parsed.length === 0) {
        console.error('❌ Parsing failed');
        return;
    }
    
    console.log('✅ Parsing successful!');
    console.log('First record:', parsed[0]);
    
    // Test backend connection
    try {
        console.log('Testing backend connection...');
        const health = await fetch(`${API_BASE_URL}/health`);
        console.log('Backend health:', await health.json());
        
        // Try to send data
        console.log('Sending test data...');
        const response = await fetch(`${API_BASE_URL}/employees`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsed)
        });
        
        const result = await response.json();
        console.log('Import result:', result);
        
        alert(`Test successful!\n\nBackend: ${health.status}\nImport: ${response.status}\nMessage: ${result.message || 'No message'}`);
        
    } catch (error) {
        console.error('❌ Test failed:', error);
        alert(`Test failed:\n\n${error.message}\n\nMake sure backend is running on port 4000`);
    }
}

// Add this to your HTML temporarily to test
// <button onclick="testImport()" class="btn btn-info">Test Import</button>