const TransactionModel = require('../models/transactionModel');
const ProductModel = require('../models/productModel');
const CustomerModel = require('../models/customerModel');

const TransactionController = {

  // Create Transaction
  createTransaction: async (req, res) => {

    const { customerId, items } = req.body;

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Customer ID and transaction items are required'
      });
    }

    try {

      // Validasi customer
      const customer = await CustomerModel.findById(customerId);

      if (!customer) {
        return res.status(404).json({
          message: 'Customer not found'
        });
      }

      let totalAmount = 0;

      const processedItems = [];

      // Cek produk dan stok
      for (const item of items) {

        const product = await ProductModel.findById(item.productId);

        if (!product) {
          return res.status(404).json({
            message: `Product with ID ${item.productId} not found`
          });
        }

        if (product.stock < item.quantity) {
          return res.status(400).json({
            message: `Not enough stock for product ${product.name}. Available: ${product.stock}`
          });
        }

        totalAmount += product.price * item.quantity;

        processedItems.push({
          productId: product.id,
          quantity: item.quantity,
          pricePerItem: product.price,
          currentStock: product.stock,
          name: product.name,
          description: product.description,
          imageUrl: product.image_url
        });

      }

      // Buat transaksi
      const transactionId = await TransactionModel.createTransaction(
        customerId,
        totalAmount,
        'pending'
      );

      // Simpan item transaksi
      for (const item of processedItems) {

        await TransactionModel.addTransactionItem(
          transactionId,
          item.productId,
          item.quantity,
          item.pricePerItem
        );

        // Update stok produk
        await ProductModel.update(
          item.productId,
          item.name,
          item.description,
          item.pricePerItem,
          item.currentStock - item.quantity,
          item.imageUrl
        );

      }

      res.status(201).json({
        message: 'Transaction created successfully',
        transactionId
      });

    } catch (error) {

      console.error('Error creating transaction:', error);

      res.status(500).json({
        message: 'Error creating transaction'
      });

    }
  },

  // Get Transaction By ID
  getTransactionById: async (req, res) => {

    const { id } = req.params;

    try {

      const transactionItems = await TransactionModel.findById(id);

      if (transactionItems.length === 0) {
        return res.status(404).json({
          message: 'Transaction not found'
        });
      }

      const transaction = {
        id: transactionItems[0].id,
        customer_id: transactionItems[0].customer_id,
        total_amount: transactionItems[0].total_amount,
        status: transactionItems[0].status,
        transaction_date: transactionItems[0].transaction_date,

        items: transactionItems.map(item => ({
          item_id: item.item_id,
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          price_per_item: item.price_per_item
        }))
      };

      res.status(200).json(transaction);

    } catch (error) {

      console.error('Error getting transaction by ID:', error);

      res.status(500).json({
        message: 'Error getting transaction'
      });

    }
  },

  // Get Transactions By Customer ID
  getTransactionsByCustomerId: async (req, res) => {

    const { customerId } = req.params;

    try {

      const transactionItems = await TransactionModel.findByCustomerId(customerId);

      if (transactionItems.length === 0) {
        return res.status(404).json({
          message: 'No transactions found for this customer'
        });
      }

      const transactionsMap = new Map();

      transactionItems.forEach(item => {

        if (!transactionsMap.has(item.id)) {

          transactionsMap.set(item.id, {
            id: item.id,
            customer_id: item.customer_id,
            total_amount: item.total_amount,
            status: item.status,
            transaction_date: item.transaction_date,
            items: []
          });

        }

        transactionsMap.get(item.id).items.push({
          item_id: item.item_id,
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          price_per_item: item.price_per_item
        });

      });

      res.status(200).json(
        Array.from(transactionsMap.values())
      );

    } catch (error) {

      console.error('Error getting transactions by customer ID:', error);

      res.status(500).json({
        message: 'Error getting transactions'
      });

    }
  },

  // Update Transaction Status
  updateTransactionStatus: async (req, res) => {

    const { id } = req.params;

    const { status } = req.body;

    if (!status || !['pending', 'completed', 'cancelled'].includes(status)) {

      return res.status(400).json({
        message: 'Invalid status provided'
      });

    }

    try {

      const affectedRows = await TransactionModel.updateStatus(id, status);

      if (affectedRows === 0) {

        return res.status(404).json({
          message: 'Transaction not found or no changes made'
        });

      }

      res.status(200).json({
        message: 'Transaction status updated successfully'
      });

    } catch (error) {

      console.error('Error updating transaction status:', error);

      res.status(500).json({
        message: 'Error updating transaction status'
      });

    }
  },

  // Delete Transaction
  deleteTransaction: async (req, res) => {

    const { id } = req.params;

    try {

      const affectedRows = await TransactionModel.delete(id);

      if (affectedRows === 0) {

        return res.status(404).json({
          message: 'Transaction not found'
        });

      }

      res.status(200).json({
        message: 'Transaction deleted successfully'
      });

    } catch (error) {

      console.error('Error deleting transaction:', error);

      res.status(500).json({
        message: 'Error deleting transaction'
      });

    }
  },

  // Get All Transactions
  getAllTransactions: async (req, res) => {

    try {

      const transactionItems = await TransactionModel.getAll();

      if (transactionItems.length === 0) {
        return res.status(200).json([]);
      }

      const transactionsMap = new Map();

      transactionItems.forEach(item => {

        if (!transactionsMap.has(item.id)) {

          transactionsMap.set(item.id, {
            id: item.id,
            customer_id: item.customer_id,
            total_amount: item.total_amount,
            status: item.status,
            transaction_date: item.transaction_date,
            items: []
          });

        }

        transactionsMap.get(item.id).items.push({
          item_id: item.item_id,
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          price_per_item: item.price_per_item
        });

      });

      res.status(200).json(
        Array.from(transactionsMap.values())
      );

    } catch (error) {

      console.error('Error getting all transactions:', error);

      res.status(500).json({
        message: 'Error getting all transactions'
      });

    }
  }

};

module.exports = TransactionController;