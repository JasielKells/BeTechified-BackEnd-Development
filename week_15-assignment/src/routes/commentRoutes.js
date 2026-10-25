const express = require('express');
const commentController = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idParamValidation } = require('../validations/commentValidation');

const router = express.Router();

router.get('/', commentController.listComments);
router.delete('/:id', protect, idParamValidation, validate, commentController.deleteComment);

module.exports = router;