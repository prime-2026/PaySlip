const nodemailer = require('nodemailer');
const puppeteer = require('puppeteer');

// Generate PDF from HTML
async function generatePDFBuffer(html) {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-software-rasterizer'
      ],
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined
    });

    const page = await browser.newPage();
    
    // Set viewport for A4
    await page.setViewport({ width: 794, height: 1123 }); // A4 dimensions in pixels
    
    await page.setContent(html, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    // Wait for any dynamic content
    await page.waitForTimeout(1000);

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '10mm',
        bottom: '10mm',
        left: '10mm',
        right: '10mm'
      },
      preferCSSPageSize: true,
      timeout: 30000
    });

    return pdfBuffer;
  } catch (error) {
    console.error('❌ PDF generation error:', error);
    throw new Error(`PDF generation failed: ${error.message}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Send email with PDF attachment
async function sendEmail(to, subject, html) {
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection
    await transporter.verify();
    console.log('✅ SMTP connection verified');

    // Generate PDF
    console.log('📄 Generating PDF...');
    const pdfBuffer = await generatePDFBuffer(html);
    console.log('✅ PDF generated successfully');

    // Send email
    const mailOptions = {
      from: `"PrimeEdge HR" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject || 'Your Payslip',
      text: 'Please find your payslip attached.',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2c3e50;">Your Payslip</h2>
          <p>Dear Employee,</p>
          <p>Please find your payslip for the month attached as a PDF file.</p>
          <p>If you have any questions regarding your payslip, please contact the HR department.</p>
          <br>
          <p>Best regards,</p>
          <p><strong>PrimeEdge Info Solutions Pvt Ltd</strong></p>
          <p>HR Department</p>
          <hr>
          <p style="font-size: 12px; color: #7f8c8d;">
            This is an automated email. Please do not reply to this message.
          </p>
        </div>
      `,
      attachments: [
        {
          filename: 'payslip.pdf',
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    };

    console.log(`📨 Sending email to: ${to}`);
    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent: ${info.messageId}`);
    
    return info;
  } catch (error) {
    console.error('❌ Email sending error:', error);
    throw new Error(`Email sending failed: ${error.message}`);
  }
}

// Send payslip to employee
exports.sendPayslip = async (req, res) => {
  try {
    const { email, subject, html } = req.body;

    if (!email || !html) {
      return res.status(400).json({ 
        error: "Missing required fields",
        details: "Email and HTML content are required"
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ 
        error: "Invalid email format"
      });
    }

    await sendEmail(email, subject, html);
    
    res.json({ 
      message: `Payslip sent successfully to ${email}`,
      timestamp: new Date().toISOString()
    });
    
  } catch (err) {
    console.error("❌ Send payslip error:", err);
    res.status(500).json({ 
      error: "Failed to send payslip",
      details: err.message,
      timestamp: new Date().toISOString()
    });
  }
};

// Send bulk payslips
exports.sendBulkPayslips = async (req, res) => {
  try {
    const { employees } = req.body;

    if (!Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({ 
        error: "No employees provided" 
      });
    }

    const results = [];
    const errors = [];

    // Process emails with delay to avoid rate limiting
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      
      try {
        if (!emp.email || !emp.html) {
          errors.push({
            email: emp.email || 'Unknown',
            error: 'Missing email or HTML content'
          });
          continue;
        }

        console.log(`Processing ${i + 1}/${employees.length}: ${emp.email}`);
        
        await sendEmail(emp.email, emp.subject || 'Your Payslip', emp.html);
        
        results.push({
          email: emp.email,
          status: 'sent',
          timestamp: new Date().toISOString()
        });

        // Delay between emails (1 second)
        if (i < employees.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
      } catch (error) {
        console.error(`Failed to send to ${emp.email}:`, error.message);
        errors.push({
          email: emp.email,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    }

    res.json({
      message: `Processed ${employees.length} employees`,
      sent: results.length,
      failed: errors.length,
      results,
      errors
    });

  } catch (err) {
    console.error("❌ Bulk send error:", err);
    res.status(500).json({ 
      error: "Bulk send operation failed",
      details: err.message 
    });
  }
};