const Joi = require('joi');

const CreateArticleSchema = Joi.object({
  title: Joi.string().min(5).max(200).required().trim(),
  content: Joi.string().min(20).required()
});

const UpdateArticleSchema = Joi.object({
  title: Joi.string().min(5).max(200).trim(),
  content: Joi.string().min(20)
}).min(1); // At least one field required for update

const validateArticle = (req, res, next) => {
  const { error } = CreateArticleSchema.validate(req.body);

  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  next();
};

const validateUpdateArticle = (req, res, next) => {
  const { error } = UpdateArticleSchema.validate(req.body);

  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  next();
};

module.exports = {
  validateArticle,
  validateUpdateArticle
};