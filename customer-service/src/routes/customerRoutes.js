const express = require('express');
const router = express.Router();

const CustomerController = require('../controllers/customerController');

// Create customer
router.post('/', CustomerController.createCustomer);

// Get all customers
router.get('/', CustomerController.getAllCustomers);

// Get customer by ID
router.get('/:id', CustomerController.getCustomerById);

// Get customer by User ID
router.get('/user/:userId', CustomerController.getCustomerByUserId);

// Update customer
router.put('/:id', CustomerController.updateCustomer);

// Delete customer
router.delete('/:id', CustomerController.deleteCustomer);

module.exports = router;