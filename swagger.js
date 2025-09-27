const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Swipe Interview Assistant API',
      version: '1.0.0',
      description: 'API for resume parsing and AI-powered interview assistance',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:5002',
        description: 'Development server'
      }
    ],
    components: {
      schemas: {
        Error: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            }
          }
        },
        SuccessResponse: {
          type: 'object',
          required: ['ok'],
          properties: {
            ok: {
              type: 'boolean',
              example: true,
              description: 'Success indicator'
            }
          }
        },
        ResumeUploadResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                fileName: {
                  type: 'string',
                  description: 'Original filename of uploaded resume'
                },
                textPreview: {
                  type: 'string',
                  description: 'First 1000 characters of extracted text'
                },
                extracted: {
                  type: 'object',
                  description: 'Extracted fields from resume',
                  properties: {
                    name: { type: 'string' },
                    email: { type: 'string' },
                    phone: { type: 'string' },
                    skills: { 
                      type: 'array',
                      items: { type: 'string' }
                    },
                    experience: { 
                      type: 'array',
                      items: { type: 'string' }
                    },
                    education: { 
                      type: 'array',
                      items: { type: 'string' }
                    }
                  }
                }
              }
            }
          ]
        },
        QuestionGenerationRequest: {
          type: 'object',
          properties: {
            index: {
              type: 'integer',
              minimum: 0,
              maximum: 5,
              description: 'Question index (0-5)',
              example: 0
            }
          }
        },
        QuestionGenerationResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                question: {
                  type: 'string',
                  description: 'Generated interview question'
                },
                difficulty: {
                  type: 'string',
                  enum: ['Easy', 'Medium', 'Hard'],
                  description: 'Question difficulty level (capitalized)'
                }
              }
            }
          ]
        },
        AnswerScoringRequest: {
          type: 'object',
          required: ['question', 'answer', 'difficulty'],
          properties: {
            question: {
              type: 'string',
              description: 'The interview question that was asked'
            },
            answer: {
              type: 'string',
              description: 'The candidate\'s answer'
            },
            difficulty: {
              type: 'string',
              enum: ['Easy', 'Medium', 'Hard'],
              description: 'Question difficulty level (capitalized)'
            }
          }
        },
        AnswerScoringResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                score: {
                  type: 'number',
                  minimum: 0,
                  maximum: 100,
                  description: 'Answer score out of 100'
                },
                feedback: {
                  type: 'string',
                  description: 'Detailed feedback on the answer'
                },
                strengths: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Answer strengths identified'
                },
                improvements: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Areas for improvement'
                }
              }
            }
          ]
        },
        FinalizeRequest: {
          type: 'object',
          required: ['transcript'],
          properties: {
            transcript: {
              type: 'string',
              description: 'Complete interview transcript'
            }
          }
        },
        FinalizeResponse: {
          allOf: [
            { $ref: '#/components/schemas/SuccessResponse' },
            {
              type: 'object',
              properties: {
                overallScore: {
                  type: 'number',
                  minimum: 0,
                  maximum: 100,
                  description: 'Overall interview score'
                },
                summary: {
                  type: 'string',
                  description: 'Interview performance summary'
                },
                recommendations: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Improvement recommendations'
                },
                skillsAssessment: {
                  type: 'object',
                  description: 'Assessment of various skills'
                }
              }
            }
          ]
        }
      }
    }
  },
  apis: ['./routes/*.js', './server.js'], // paths to files containing OpenAPI definitions
};

const specs = swaggerJsdoc(options);

module.exports = {
  swaggerUi,
  specs
};