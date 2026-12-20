const express = require('express');
const {
  validateRegister,
  validateLogin
} = require('../validations/user.validation.js');

const {
  registerUser,
  loginUser
} = require('../controllers/user.controller.js');

const upload = require('../middleware/upload.js');

const router = express.Router();

// Upload route with explicit Multer error handling
router.post(
  '/upload',
  (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        console.error('Multer error:', err);
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload error'
        });
      }
      next();
    });
  },
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    res.status(200).json({
      success: true,
      fileUrl: req.file.path,
      fileName: req.file.filename
    });
  }
);

router.post('/sign-up', validateRegister, registerUser);
router.post('/login', validateLogin, loginUser);

module.exports = router;