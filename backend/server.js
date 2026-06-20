const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const nodemailer = require("nodemailer");
const htmlToPdf = require("html-pdf-node");


dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());



// Logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
    next();
});

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ====== UPDATE THESE ROUTES TO MATCH FRONTEND ======

// Health check (frontend calls GET /api/health)
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString() 
    });
});

// Get employees (frontend calls GET /api/employees)
app.get('/api/employees', (req, res) => {
    res.json({
        success: true,
        count: employees.length,
        data: employees
    });
});



// Import CSV (frontend calls POST /api/employees)
app.post('/api/employees', (req, res) => {
    console.log("Imported CSV:", req.body);

    if (!Array.isArray(req.body)) {
        return res.status(400).json({ success: false, message: "Invalid CSV data" });
    }

    employees = req.body; // ✅ store imported data

    res.json({
        success: true,
        message: "CSV imported successfully",
        count: employees.length,
        data: employees
    });
});


// Generate payslips
app.post('/api/employees/generate-payslips', (req, res) => {
    res.json({
        success: true,
        message: 'Payslips generated successfully',
        count: 3
    });
});

// Send payslips via email
app.post("/api/send-payslip", async (req, res) => {
  const { email, subject, html } = req.body;

  if (!email || !html) {
    return res.status(400).json({ error: "Missing email or html" });
  }

  try {
    // 1️⃣ Convert HTML to PDF
    let file = { content: html };
    let pdfBuffer = await htmlToPdf.generatePdf(file, { format: "A4" });

    // 2️⃣ Send email with PDF attachment
    await transporter.sendMail({
      from: `"Payslip System" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: subject || "Payslip",
      text: "Please find your payslip attached as PDF.",
      attachments: [
        {
          filename: "payslip.pdf",
          content: pdfBuffer
        }
      ]
    });

    res.json({ success: true, message: "Payslip PDF sent successfully" });

  } catch (error) {
    console.error("❌ PDF Email error:", error);
    res.status(500).json({ error: "Failed to send payslip PDF" });
  }
});

// Root route
app.get('/', (req, res) => {
    res.json({
        message: 'Payslip System API',
        version: '1.0.0',
        endpoints: {
            health: 'GET /api/health',
            employees: 'GET /api/employees',
            import: 'POST /api/employees',
            generate: 'POST /api/employees/generate-payslips',
            send: 'POST /api/employees/send-payslips'
        }
    });
});

// Start server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`✅ Backend server running on http://localhost:${PORT}`);
    console.log(`📊 Frontend should connect to: http://localhost:${PORT}`);
    console.log('\n✅ Active endpoints:');
    console.log(`   GET  http://localhost:${PORT}/api/health`);
    console.log(`   GET  http://localhost:${PORT}/api/employees`);
    console.log(`   POST http://localhost:${PORT}/api/employees (CSV import)`);
    console.log(`   POST http://localhost:${PORT}/api/employees/generate-payslips`);
    console.log(`   POST http://localhost:${PORT}/api/employees/send-payslips`);
});