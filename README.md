# Swipe Interview Assistant API

A comprehensive backend API for resume parsing and AI-powered interview assistance.

## 🚀 Features

- **Resume Parsing**: Upload and extract structured data from PDF/DOCX resumes
- **AI Question Generation**: Generate context-aware interview questions
- **Answer Scoring**: Evaluate and score candidate responses
- **Interview Finalization**: Generate comprehensive interview reports
- **Interactive API Documentation**: Swagger UI for easy API exploration

## 📋 Prerequisites

- Node.js (v18.x or higher)
- npm or yarn

## 🔧 Installation

1. Clone the repository
```bash
git clone <repository-url>
cd swipe-interview-assistant/backend
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your configuration
```

## 🏃‍♂️ Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:5002` by default.

## 📚 API Documentation

### Interactive Documentation
Once the server is running, visit: `http://localhost:5002/api-docs`

This provides a complete interactive Swagger UI where you can:
- Explore all API endpoints
- Test endpoints directly from the browser
- View request/response schemas
- See example payloads

### API Endpoints Overview

#### System
- `GET /api/health` - Health check endpoint

#### Resume Processing
- `POST /api/resume/upload` - Upload and parse resume files

#### AI Interview Assistant
- `POST /api/ai/generate-question` - Generate interview questions
- `POST /api/ai/score-answer` - Score candidate answers
- `POST /api/ai/finalize` - Generate final interview report

## 📝 API Usage Examples

### 1. Health Check
```bash
curl -X GET http://localhost:5002/api/health
```

### 2. Upload Resume
```bash
curl -X POST http://localhost:5002/api/resume/upload \
  -F "resume=@path/to/resume.pdf"
```

### 3. Generate Question
```bash
curl -X POST http://localhost:5002/api/ai/generate-question \
  -H "Content-Type: application/json" \
  -d '{"index": 0}'
```

### 4. Score Answer
```bash
curl -X POST http://localhost:5002/api/ai/score-answer \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is your experience with React?",
    "answer": "I have 3 years of experience with React...",
    "difficulty": "medium"
  }'
```

### 5. Finalize Interview
```bash
curl -X POST http://localhost:5002/api/ai/finalize \
  -H "Content-Type: application/json" \
  -d '{
    "transcript": "Complete interview transcript..."
  }'
```

## 📁 Project Structure

```
backend/
├── middleware/          # Express middleware
│   └── upload.js       # File upload handling
├── routes/             # API route definitions
│   ├── ai.js          # AI-related endpoints
│   └── resume.js      # Resume processing endpoints
├── services/          # Business logic
│   ├── ai.js         # AI service functions
│   └── resumeParser.js # Resume parsing logic
├── uploads/           # File upload directory
├── swagger.js         # Swagger configuration
├── server.js          # Main application file
└── package.json       # Dependencies and scripts
```

## 🔒 Security Considerations

- File uploads are validated for type (PDF/DOCX only)
- CORS is configured with environment-specific origins
- Request size limits are enforced (5MB max)
- All errors are properly handled and sanitized

## 🌍 Environment Variables

```env
PORT=5002                    # Server port
CLIENT_ORIGIN=*              # CORS allowed origins
API_URL=http://localhost:5002 # API base URL for Swagger
```

## 📊 Response Formats

### Success Response
All successful responses follow this structure:
```json
{
  "ok": true,
  // ... additional data
}
```

### Error Response
All error responses follow this structure:
```json
{
  "error": "Error message description"
}
```

## 🔍 Monitoring and Debugging

- Server logs are output to console
- Error details are logged for debugging
- Health endpoint available for monitoring
- Swagger UI provides endpoint testing capabilities

## 📄 License

This project is licensed under the ISC License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For support, please contact the development team or create an issue in the repository.