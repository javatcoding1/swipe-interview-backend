const router = require('express').Router();
const upload = require('../middleware/upload');
const { parsePdf, parseDocx, extractResumeFields } = require('../services/resumeParser');

/**
 * @swagger
 * /api/resume/upload:
 *   post:
 *     summary: Upload and parse a resume file
 *     tags: [Resume]
 *     description: Upload a PDF or DOCX resume file and extract structured information
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - resume
 *             properties:
 *               resume:
 *                 type: string
 *                 format: binary
 *                 description: Resume file (PDF or DOCX format)
 *     responses:
 *       200:
 *         description: Resume uploaded and parsed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResumeUploadResponse'
 *             example:
 *               ok: true
 *               fileName: "john_doe_resume.pdf"
 *               textPreview: "John Doe\nSoftware Engineer\nEmail: john@example.com..."
 *               extracted:
 *                 name: "John Doe"
 *                 email: "john@example.com"
 *                 phone: "+1-234-567-8900"
 *                 skills: ["JavaScript", "React", "Node.js"]
 *                 experience: ["Software Engineer at TechCorp (2020-2023)"]
 *                 education: ["B.S. Computer Science, University ABC (2020)"]
 *       400:
 *         description: Bad request - file missing or invalid format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             examples:
 *               no_file:
 *                 value:
 *                   error: "File required (PDF/DOCX)"
 *               invalid_format:
 *                 value:
 *                   error: "Only PDF or DOCX allowed"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               error: "Failed to parse resume"
 */
router.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'File required (PDF/DOCX)' });
    const forceLLM = String(req.query.llm || '0') === '1';

    const { text, extracted } = await extractResumeFields({
      fullPath: req.file.path,
      mimetype: req.file.mimetype,
      forceLLM
    });

    res.json({
      ok: true,
      fileName: req.file.originalname,
      extracted,                 // {name,email,phone,_llm_used}
      textPreview: text.slice(0, 1500)
    });
  } catch (e) {
    console.error('[ResumeUpload] error:', e?.message || e);
    res.status(500).json({ error: 'Failed to parse resume' });
  }
});

module.exports = router;
