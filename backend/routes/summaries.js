const express = require('express');
const router = express.Router();
const auth = require('../utils/authMiddleware');
const {
  createSummary,
  listSummaries,
  getSummary,
  compareSummaries,
  deleteSummary
} = require('../controllers/summaryController');

router.post('/', auth, createSummary);
router.get('/', auth, listSummaries);
router.get('/:id', auth, getSummary);
router.post('/compare', auth, compareSummaries);
router.delete('/:id', auth, deleteSummary);

module.exports = router;
