const router = require('express').Router();
const { generateQuestion, scoreAnswer, finalize } = require('../services/ai');

/**
 * @swagger
 * /api/ai/generate-question:
 *   post:
 *     summary: Generate an interview question
 *     tags: [AI Interview]
 *     description: Generate a context-aware interview question based on the specified index
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/QuestionGenerationRequest'
 *           example:
 *             index: 2
 *     responses:
 *       200:
 *         description: Question generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/QuestionGenerationResponse'
 *             example:
 *               ok: true
 *               question: "Design JWT-based auth for a React frontend and Node/Express backend."
 *               difficulty: "Medium"
 *       500:
 *         description: Failed to generate question
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               error: "Failed to generate question"
 */
router.post('/generate-question', async (req, res) => {
  try {
    const raw = req.body?.index;
    const index = Number.isFinite(raw) ? raw : parseInt(raw ?? 0, 10);
    const data = await generateQuestion(index);
    return res.json({ ok: true, ...data });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Failed to generate question' });
  }
});


/**
 * @swagger
 * /api/ai/score-answer:
 *   post:
 *     summary: Score an interview answer
 *     tags: [AI Interview]
 *     description: Evaluate and score a candidate's answer to an interview question
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AnswerScoringRequest'
 *           example:
 *             question: "What is your experience with React?"
 *             answer: "I have 3 years of experience with React, building component-based UIs and managing state with Redux."
 *             difficulty: "Medium"
 *     responses:
 *       200:
 *         description: Answer scored successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AnswerScoringResponse'
 *             example:
 *               ok: true
 *               score: 85
 *               feedback: "Good understanding of React fundamentals and state management"
 *               strengths: ["Mentioned practical experience", "Understood state management"]
 *               improvements: ["Could elaborate on specific projects", "Mention hooks or modern patterns"]
 *       500:
 *         description: Failed to score answer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               error: "Failed to score answer"
 */
router.post('/score-answer', async (req, res) => {
  try {
    const { question, answer, difficulty } = req.body;
    const data = await scoreAnswer({ question, answer, difficulty });
    res.json({ ok: true, ...data });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to score answer' });
  }
});

/**
 * @swagger
 * /api/ai/finalize:
 *   post:
 *     summary: Finalize interview and generate report
 *     tags: [AI Interview]
 *     description: Process the complete interview transcript and generate final assessment report
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FinalizeRequest'
 *           example:
 *             transcript: "Q: Tell me about yourself. A: I'm a software engineer with 5 years of experience..."
 *     responses:
 *       200:
 *         description: Interview finalized successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FinalizeResponse'
 *             example:
 *               ok: true
 *               overallScore: 78
 *               summary: "Strong technical candidate with good communication skills"
 *               recommendations: ["Work on system design concepts", "Practice behavioral questions"]
 *               skillsAssessment:
 *                 technical: 85
 *                 communication: 75
 *                 problem_solving: 80
 *       500:
 *         description: Failed to finalize interview
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               error: "Failed to finalize"
 */
router.post('/finalize', async (req, res) => {
  try {
    const { transcript } = req.body;
    const data = await finalize({ transcript });
    res.json({ ok: true, ...data });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to finalize' });
  }
});

module.exports = router;
