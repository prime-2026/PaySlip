const { pool } = require('../config/database');

class Employee {
  // Create new employee
  static async create(employeeData) {
    const fields = Object.keys(employeeData).join(', ');
    const placeholders = Object.keys(employeeData).map(() => '?').join(', ');
    const values = Object.values(employeeData);
    
    const query = `INSERT INTO employees (${fields}) VALUES (${placeholders})`;
    const [result] = await pool.execute(query, values);
    return result.insertId;
  }

  // Get all employees
  static async findAll() {
    const [rows] = await pool.execute('SELECT * FROM employees ORDER BY name');
    return rows;
  }

  // Find employee by ID
  static async findById(id) {
    const [rows] = await pool.execute('SELECT * FROM employees WHERE id = ?', [id]);
    return rows[0];
  }

  // Find employee by email
  static async findByEmail(email) {
    const [rows] = await pool.execute('SELECT * FROM employees WHERE email = ?', [email]);
    return rows[0];
  }

  // Update employee
  static async update(id, employeeData) {
    const fields = Object.keys(employeeData).map(field => `${field} = ?`).join(', ');
    const values = [...Object.values(employeeData), id];
    
    const query = `UPDATE employees SET ${fields} WHERE id = ?`;
    const [result] = await pool.execute(query, values);
    return result.affectedRows;
  }

  // Delete employee
  static async delete(id) {
    const [result] = await pool.execute('DELETE FROM employees WHERE id = ?', [id]);
    return result.affectedRows;
  }

  // Delete all employees
  static async deleteAll() {
    const [result] = await pool.execute('DELETE FROM employees');
    return result.affectedRows;
  }

  // Batch insert employees
  static async batchCreate(employees) {
    if (employees.length === 0) return [];
    
    const fields = Object.keys(employees[0]).join(', ');
    const placeholders = employees.map(() => 
      '(' + Object.keys(employees[0]).map(() => '?').join(', ') + ')'
    ).join(', ');
    
    const values = employees.flatMap(emp => Object.values(emp));
    
    const query = `INSERT INTO employees (${fields}) VALUES ${placeholders}`;
    const [result] = await pool.execute(query, values);
    return result;
  }

  // Search employees by name
  static async searchByName(searchTerm) {
    const [rows] = await pool.execute(
      'SELECT * FROM employees WHERE name LIKE ? ORDER BY name',
      [`%${searchTerm}%`]
    );
    return rows;
  }
}

module.exports = Employee;