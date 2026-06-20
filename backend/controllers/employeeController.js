const Employee = require('../models/Employee');

// Helper functions
const cleanNumber = (val) => {
  if (val === undefined || val === null || val === "" || val === "NIL") return 0;
  const num = Number(String(val).trim());
  return isNaN(num) ? 0 : num;
};

const normalizeKeys = (obj) => {
  const map = {
    "gross pay": "gross",
    gross_pay: "gross",
    "total deductions": "total_deductions",
    total_deduction: "total_deductions",
    "basic salary": "basic_salary",
    "house rent allowance": "hra",
    "medical reimbursement": "medical",
    "special allowance": "special",
    "transport allowance": "transport",
    "emp name": "name",
    "full name": "name",
    "employee id": "emp_id",
    "employee_id": "emp_id",
  };

  let newObj = {};
  for (let key in obj) {
    let cleanKey = key.toLowerCase().trim().replace(/\s+/g, " ");
    if (map[cleanKey]) cleanKey = map[cleanKey];
    newObj[cleanKey] = obj[key];
  }
  return newObj;
};

// Import employees from CSV data
exports.importEmployees = async (req, res) => {
  try {
    const rawData = req.body;
    
    if (!Array.isArray(rawData) || rawData.length === 0) {
      return res.status(400).json({ error: "No data provided" });
    }

    // Process and normalize data
    const employees = rawData.map((raw) => {
      const e = normalizeKeys(raw);

      // Clean name
      const fullName = (e.name || "")
        .toString()
        .replace(/\s+/g, " ")
        .trim();

      // Calculate gross if not provided
      const gross = cleanNumber(e.gross) ||
        (cleanNumber(e.basic_salary) +
         cleanNumber(e.hra) +
         cleanNumber(e.medical) +
         cleanNumber(e.special) +
         cleanNumber(e.transport));

      // Calculate deductions if not provided
      const total_deductions = cleanNumber(e.total_deductions) ||
        (cleanNumber(e.pf) +
         cleanNumber(e.pt) +
         cleanNumber(e.esi) +
         cleanNumber(e.no_work_report_deduction) +
         cleanNumber(e.leave_deduction));

      // Calculate net pay
      const net_pay = cleanNumber(e.net_pay) || (gross - total_deductions + cleanNumber(e.ov));

      return {
        emp_id: e.emp_id?.toString().trim() || `EMP${Date.now()}`,
        name: fullName,
        email: e.email?.toString().trim(),
        phone: e.phone?.toString().trim(),
        designation: e.designation?.toString().trim(),
        doj: e.doj?.toString().trim(),
        bank_ac: e.bank_ac?.toString().trim(),
        month: e.month?.toString().trim() || new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
        days_in_month: cleanNumber(e.days_in_month) || 30,
        work_days: cleanNumber(e.work_days) || 26,
        lop: e.lop?.toString().trim() || "NIL",
        pfno: e.pfno?.toString().trim(),
        esino: e.esino?.toString().trim(),
        basic_salary: cleanNumber(e.basic_salary),
        hra: cleanNumber(e.hra),
        medical: cleanNumber(e.medical),
        special: cleanNumber(e.special),
        transport: cleanNumber(e.transport),
        pf: cleanNumber(e.pf),
        pt: cleanNumber(e.pt),
        esi: cleanNumber(e.esi),
        no_work_report_deduction: cleanNumber(e.no_work_report_deduction),
        leave_deduction: cleanNumber(e.leave_deduction),
        gross,
        total_deductions,
        net_pay,
        ov: cleanNumber(e.ov),
      };
    });

    // Clear existing data and insert new
    await Employee.deleteAll();
    const result = await Employee.batchCreate(employees);

    res.json({
      message: "Employees imported successfully",
      count: employees.length,
      inserted: result.affectedRows
    });

  } catch (err) {
    console.error("❌ Import error:", err);
    res.status(500).json({ error: "Failed to import employees", details: err.message });
  }
};

// Get all employees
exports.getAllEmployees = async (req, res) => {
  try {
    const employees = await Employee.findAll();
    res.json(employees);
  } catch (err) {
    console.error("❌ Fetch error:", err);
    res.status(500).json({ error: "Failed to fetch employees", details: err.message });
  }
};

// Search employees
exports.searchEmployees = async (req, res) => {
  try {
    const { search } = req.query;
    
    if (!search || search.trim() === '') {
      const employees = await Employee.findAll();
      return res.json(employees);
    }

    const employees = await Employee.searchByName(search);
    res.json(employees);
  } catch (err) {
    console.error("❌ Search error:", err);
    res.status(500).json({ error: "Search failed", details: err.message });
  }
};

// Get single employee
exports.getEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findById(id);
    
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }
    
    res.json(employee);
  } catch (err) {
    console.error("❌ Fetch error:", err);
    res.status(500).json({ error: "Failed to fetch employee", details: err.message });
  }
};

// Update employee
exports.updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedData = req.body;
    
    const affectedRows = await Employee.update(id, updatedData);
    
    if (affectedRows === 0) {
      return res.status(404).json({ error: "Employee not found" });
    }
    
    res.json({ message: "Employee updated successfully" });
  } catch (err) {
    console.error("❌ Update error:", err);
    res.status(500).json({ error: "Failed to update employee", details: err.message });
  }
};

// Delete employee
exports.deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    
    const affectedRows = await Employee.delete(id);
    
    if (affectedRows === 0) {
      return res.status(404).json({ error: "Employee not found" });
    }
    
    res.json({ message: "Employee deleted successfully" });
  } catch (err) {
    console.error("❌ Delete error:", err);
    res.status(500).json({ error: "Failed to delete employee", details: err.message });
  }
};