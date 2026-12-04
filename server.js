


require("dotenv").config();

const express = require("express");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: "10mb" }));

// Serve frontend files
app.use(express.static("public", {
    dotfiles: "deny"
}));
app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});

// Resume analysis API
app.post("/api/analyze", async (req, res) => {
    try {
        // Check API key
        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: "Gemini API key is missing in .env"
            });
        }

        // Import Gemini SDK
        const { GoogleGenAI } = await import("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        // Get user input
        const { resumeText, jobDescription } = req.body;

        if (!resumeText || !jobDescription) {
            return res.status(400).json({
                error: "Please provide both resume and job description."
            });
        }

        // Gemini prompt
        const prompt = `
You are an experienced technology career advisor, university graduate recruiter, and ATS specialist with expertise in evaluating fresh graduate and internship resumes for the technology industry.

Analyze the candidate's resume against the provided job description, focusing on their suitability for internships and entry-level technology positions.

Evaluate their technical skills, programming knowledge, academic qualifications, certifications, personal projects, internships, and relevant extracurricular experience.

Identify how well their profile matches the job requirements. Since the candidate may be a student or fresh graduate, do not unfairly penalize them for having limited professional work experience. Consider academic projects and practical skills as evidence of their abilities.

Identify skill gaps and recommend specific improvements that can increase their chances of securing an internship or entry-level technology position.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return only a valid JSON object with these exact fields:

{
    "ats_score": 75,
    "summary": "A clear assessment of the candidate's suitability for the internship or entry-level technology role.",
    "strengths": [
        "Relevant technical skills",
        "Academic projects and practical experience"
    ],
    "missing_keywords": [
        "Technical skills or tools required by the job description but missing from the resume"
    ],
    "improvements": [
        "Specific and achievable suggestions to improve the resume"
    ]
}

RULES:

1. Give a realistic ATS score between 0 and 100 based on the actual match between the resume and job description.

2. Evaluate candidates fairly. Do not penalize students or fresh graduates simply because they lack professional work experience.

3. Consider academic projects, personal projects, internships, certifications, technical skills, and practical experience.

4. Identify missing technical skills and keywords based on the specific job description. Do not invent requirements.

5. Provide practical, specific and achievable recommendations suitable for students and fresh graduates.

6. Do not assume the candidate knows a skill unless it is mentioned in their resume.

7. Never invent qualifications, experience, certifications, projects or achievements.

8. Keep the feedback professional, encouraging and easy to understand.

9. Return only valid JSON. Do not include Markdown formatting, code fences or additional text outside the JSON object.

10. Ensure all five required fields are present in the response.
`;

        // Generate analysis using Gemini
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                temperature: 0.3
            }
        });

        // Parse Gemini response
        const analysis = JSON.parse(response.text);

        // Send analysis to frontend
        res.json({
            analysis: analysis
        });

    } catch (error) {
        console.error("Analysis error:", error);

        res.status(500).json({
            error: "Resume analysis failed. Please try again."
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Resume Analyser running at http://localhost:${PORT}`);
});
