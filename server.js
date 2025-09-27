require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { swaggerUi, specs } = require('./swagger');

const resumeRoutes = require('./routes/resume');
const aiRoutes = require('./routes/ai');

const app = express();

app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    process.env.CLIENT_ORIGIN
  ].filter(Boolean),
  credentials: true
}));
app.use(express.json({ limit: '5mb' }));

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Swipe Interview Assistant API'
}));

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Health check endpoint
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 */
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/resume', resumeRoutes);
app.use('/api/ai', aiRoutes);

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`✅ Backend running on http://localhost:${PORT}`));
