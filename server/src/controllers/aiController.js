const { Category, Article } = require('../models');
const { generateJSON } = require('../services/geminiService');
const { triagePrompt } = require('../utils/prompts');
const { PRIORITIES } = require('../utils/constants');

const MAX_LENGTH = 2000;

class AiController {
  static async triage(req, res, next) {
    try {
      const { title, description } = req.body ?? {};
      if (typeof description !== 'string' || !description.trim()) {
        throw { name: 'BadRequest', message: 'Description is required' };
      }

      const [categories, articles] = await Promise.all([
        Category.findAll({ attributes: ['id', 'name'] }),
        Article.findAll({ where: { isPublished: true }, attributes: ['id', 'title'], order: [['updatedAt', 'DESC']], limit: 50 })
      ]);

      let result;
      try {
        result = await generateJSON(
          triagePrompt({
            title: String(title ?? '').slice(0, 150),
            description: description.slice(0, MAX_LENGTH),
            categories,
            articles
          })
        );
      } catch {
        throw { name: 'ServiceUnavailable', message: 'AI assistant is unavailable, please fill the form manually' };
      }

      // Jawaban AI tidak dipercaya mentah-mentah: cocokkan dengan data yang memang ada
      const category = categories.find((c) => c.name.toLowerCase() === String(result.category).toLowerCase());
      const relatedIds = Array.isArray(result.relatedArticleIds) ? result.relatedArticleIds.map(Number) : [];

      res.status(200).json({
        data: {
          categoryId: category?.id ?? null,
          categoryName: category?.name ?? null,
          priority: PRIORITIES.includes(result.priority) ? result.priority : 'medium',
          suggestion: typeof result.suggestion === 'string' ? result.suggestion.trim() : '',
          relatedArticles: articles.filter((a) => relatedIds.includes(a.id)).slice(0, 3)
        }
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AiController;
