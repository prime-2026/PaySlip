const mysql = require('mysql2/promise');
require('dotenv').config();

async function initializeDatabase() {
  try {
    // Create connection without database
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT || 3306
    });

    console.log('Creating database...');
    
    // Create database
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
    console.log(`✅ Database '${process.env.DB_NAME}' created or already exists`);
    
    // Use the database
    await connection.query(`USE ${process.env.DB_NAME}`);
    
    // Create employees table
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS employees (
        id INT PRIMARY KEY AUTO_INCREMENT,
        emp_id VARCHAR(50) UNIQUE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        designation VARCHAR(100),
        doj VARCHAR(50),
        bank_ac VARCHAR(100),
        month VARCHAR(50),
        days_in_month INT DEFAULT 30,
        work_days INT DEFAULT 26,
        lop VARCHAR(50) DEFAULT 'NIL',
        pfno VARCHAR(100),
        esino VARCHAR(100),
        basic_salary DECIMAL(10, 2) DEFAULT 0,
        hra DECIMAL(10, 2) DEFAULT 0,
        medical DECIMAL(10, 2) DEFAULT 0,
        special DECIMAL(10, 2) DEFAULT 0,
        transport DECIMAL(10, 2) DEFAULT 0,
        pf DECIMAL(10, 2) DEFAULT 0,
        pt DECIMAL(10, 2) DEFAULT 0,
        esi DECIMAL(10, 2) DEFAULT 0,
        no_work_report_deduction DECIMAL(10, 2) DEFAULT 0,
        leave_deduction DECIMAL(10, 2) DEFAULT 0,
        gross DECIMAL(10, 2) DEFAULT 0,
        total_deductions DECIMAL(10, 2) DEFAULT 0,
        net_pay DECIMAL(10, 2) DEFAULT 0,
        ov DECIMAL(10, 2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_email (email)
      )
    `;
    
    await connection.query(createTableQuery);
    console.log('✅ Employees table created or already exists');
    
    // Insert sample data
    const checkData = await connection.query('SELECT COUNT(*) as count FROM employees');
    if (checkData[0][0].count === 0) {
      const sampleData = `
        INSERT INTO employees (
          emp_id, name, email, phone, designation, doj, bank_ac, month,
          days_in_month, work_days, pfno, esino,
          basic_salary, hra, medical, special, transport,
          pf, pt, esi, gross, total_deductions, net_pay, ov
        ) VALUES (
          'PEIS001', 'Ajay Kumar', 'ajay@example.com', '+91-9999999999',
          'Software Engineer', '01.01.2023', 'XXXX1234', 'July 2025',
          31, 28, 'PF123456', 'ESI789012',
          15000, 5000, 2000, 3000, 1000,
          1800, 200, 0, 26000, 2000, 24000, 566
        )
      `;
      
      await connection.query(sampleData);
      console.log('✅ Sample data inserted');
    }
    
    await connection.end();
    console.log('✅ Database initialization completed successfully');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase };