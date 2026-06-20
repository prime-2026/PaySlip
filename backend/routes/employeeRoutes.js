const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const emailController = require('../controllers/emailController');

// Employee CRUD routes
router.post('/employees', employeeController.importEmployees);
router.get('/employees', employeeController.getAllEmployees);
router.get('/employees/search', employeeController.searchEmployees);
router.get('/employees/:id', employeeController.getEmployee);
router.put('/employees/:id', employeeController.updateEmployee);
router.delete('/employees/:id', employeeController.deleteEmployee);

// Email routes
router.post('/send-payslip', emailController.sendPayslip);
router.post('/send-bulk-payslips', emailController.sendBulkPayslips);

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'Payslips API',
    version: '1.0.0'
  });
});

module.exports = router;