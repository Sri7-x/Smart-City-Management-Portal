import { GoogleGenerativeAI } from '@google/generative-ai';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Helper: Calculate distance between two lat/lng coordinates in meters (Haversine formula)
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

export class AIService {
  /**
   * Check if there's a similar active complaint nearby within 100 meters
   */
  static async checkDuplicate(category, latitude, longitude) {
    try {
      const activeComplaints = await prisma.complaint.findMany({
        where: {
          category,
          status: {
            notIn: ['RESOLVED', 'REJECTED']
          },
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // created in last 7 days
          }
        }
      });

      for (const complaint of activeComplaints) {
        const distance = getDistanceInMeters(
          latitude,
          longitude,
          complaint.latitude,
          complaint.longitude
        );
        if (distance <= 100) {
          return true; // Duplicate found within 100 meters
        }
      }
      return false;
    } catch (error) {
      console.error('Error checking duplicate complaints:', error);
      return false;
    }
  }

  /**
   * Analyze the complaint and return classification metadata
   */
  static async analyzeComplaint(title, description, category, latitude, longitude, imagePath = null) {
    // 1. Check duplicates
    const duplicateDetected = await this.checkDuplicate(category, latitude, longitude);

    // 2. Fetch all departments to map suggestions
    const departments = await prisma.department.findMany();
    const deptMap = {};
    departments.forEach((d) => {
      deptMap[d.code] = d.id;
    });

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        console.log('Using Gemini AI for analysis...');
        const ai = new GoogleGenerativeAI(apiKey);
        const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

        let prompt = `
          You are an AI Smart City Assistant analyzing a civic complaint.
          Complaint Title: "${title}"
          Complaint Category: "${category}"
          Complaint Description: "${description}"

          Analyze this complaint and classify it. Output your response as a RAW JSON object with the following keys and no extra formatting or markdown wrappers:
          {
            "severity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
            "priorityScore": 0-100 (integer representing urgency),
            "suggestedDeptCode": "ROADS" | "WATER" | "DRAINAGE" | "WASTE" | "ELECTRICITY" | "PARKS" | "HEALTH" | "TRAFFIC" | "EMERGENCY",
            "fraudRisk": "LOW" | "MEDIUM" | "HIGH",
            "confidence": 0.0-1.0,
            "analysisReason": "A detailed 2-sentence explanation of why you classified this this way. Mention risk details."
          }
        `;

        let result;
        if (imagePath) {
          // If Gemini can analyze local image files, we would pass the image.
          // Since imagePath is likely a web URL or local buffer path, let's pass it if supported, 
          // or run text analysis. To be robust, we pass text prompt.
          result = await model.generateContent([prompt]);
        } else {
          result = await model.generateContent(prompt);
        }

        const responseText = result.response.text().trim();
        // Clean markdown block wrappers if returned by AI
        const cleanJSON = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJSON);

        const suggestedDeptId = deptMap[parsed.suggestedDeptCode] || deptMap['ROADS'] || departments[0]?.id;

        return {
          severity: parsed.severity || 'MEDIUM',
          priorityScore: parsed.priorityScore || 50,
          suggestedDeptId,
          fraudRisk: parsed.fraudRisk || 'LOW',
          duplicateDetected,
          confidence: parsed.confidence || 0.85,
          analysisReason: parsed.analysisReason || 'Automated classification completed by AI.'
        };
      } catch (error) {
        console.error('Gemini API call failed, falling back to rule-based engine:', error);
      }
    }

    // 3. Rule-Based Local Fallback Engine
    console.log('Using rule-based local AI engine...');
    const textToAnalyze = `${title} ${description} ${category}`.toLowerCase();
    
    let severity = 'MEDIUM';
    let priorityScore = 45;
    let suggestedDeptCode = 'ROADS';
    let fraudRisk = 'LOW';
    let confidence = 0.80;
    let reason = 'Parsed description via keyword heuristics.';

    // Category suggestions
    if (category.toLowerCase().includes('road') || textToAnalyze.includes('pothole') || textToAnalyze.includes('broken road')) {
      suggestedDeptCode = 'ROADS';
      severity = 'MEDIUM';
      priorityScore = 55;
      reason = 'Identified road damage pattern. Suggested Roads Department.';
    } else if (category.toLowerCase().includes('water') || textToAnalyze.includes('leak') || textToAnalyze.includes('pipe burst')) {
      suggestedDeptCode = 'WATER';
      severity = 'HIGH';
      priorityScore = 70;
      reason = 'Detected water line/pipeline leak. Suggested Water Department to prevent resource loss.';
    } else if (category.toLowerCase().includes('drain') || textToAnalyze.includes('overflow') || textToAnalyze.includes('sewage')) {
      suggestedDeptCode = 'DRAINAGE';
      severity = 'HIGH';
      priorityScore = 65;
      reason = 'Sewage overflow detected. Drainage department recommended due to sanitary risks.';
    } else if (category.toLowerCase().includes('garbage') || textToAnalyze.includes('waste') || textToAnalyze.includes('trash')) {
      suggestedDeptCode = 'WASTE';
      severity = 'LOW';
      priorityScore = 35;
      reason = 'Waste accumulation detected. Waste management assigned.';
    } else if (category.toLowerCase().includes('light') || textToAnalyze.includes('electricity') || textToAnalyze.includes('wire') || textToAnalyze.includes('pole')) {
      suggestedDeptCode = 'ELECTRICITY';
      severity = 'HIGH';
      priorityScore = 75;
      reason = 'Electrical issue detected. Electricity department recommended for electrical shock hazard.';
    } else if (category.toLowerCase().includes('park') || textToAnalyze.includes('tree') || textToAnalyze.includes('garden')) {
      suggestedDeptCode = 'PARKS';
      severity = 'LOW';
      priorityScore = 30;
      reason = 'Civic park or plant maintenance reported.';
    } else if (category.toLowerCase().includes('health') || textToAnalyze.includes('hospital') || textToAnalyze.includes('dengue') || textToAnalyze.includes('mosquito')) {
      suggestedDeptCode = 'HEALTH';
      severity = 'MEDIUM';
      priorityScore = 50;
      reason = 'Public health or hygiene complaint flagged.';
    } else if (category.toLowerCase().includes('traffic') || textToAnalyze.includes('signal') || textToAnalyze.includes('parking')) {
      suggestedDeptCode = 'TRAFFIC';
      severity = 'MEDIUM';
      priorityScore = 40;
      reason = 'Traffic disruption or signal fault reported.';
    } else if (category.toLowerCase().includes('emergency') || textToAnalyze.includes('fire') || textToAnalyze.includes('hazard')) {
      suggestedDeptCode = 'EMERGENCY';
      severity = 'CRITICAL';
      priorityScore = 95;
      reason = 'Emergency risk detected! Immediate mobilization required.';
    }

    // Adjust score based on key danger markers
    if (textToAnalyze.includes('accident') || textToAnalyze.includes('injured') || textToAnalyze.includes('hazard')) {
      severity = 'CRITICAL';
      priorityScore = Math.min(priorityScore + 25, 98);
      reason += ' Warning: description indicates active accidents/injuries.';
    }
    if (textToAnalyze.includes('school') || textToAnalyze.includes('hospital') || textToAnalyze.includes('children')) {
      priorityScore = Math.min(priorityScore + 15, 95);
      reason += ' High-priority zone (school/hospital/kids nearby) detected.';
    }
    if (textToAnalyze.includes('flood') || textToAnalyze.includes('drowning')) {
      severity = 'CRITICAL';
      priorityScore = 98;
      suggestedDeptCode = 'EMERGENCY';
      reason = 'Flood alert: High-level civic risk detected.';
    }

    // Basic Fraud Detection: check description length and gibberish
    if (description.length < 10) {
      fraudRisk = 'HIGH';
      confidence = 0.50;
      reason = 'Extremely short description submitted. Potential spam.';
    } else if (/^[a-zA-Z0-9\s]*$/.test(description) && (description.includes('asdf') || description.includes('qwerty') || description.includes('12345'))) {
      fraudRisk = 'HIGH';
      confidence = 0.40;
      reason = 'Gibberish text pattern detected. Possible test/spam complaint.';
    }

    const suggestedDeptId = deptMap[suggestedDeptCode] || deptMap['ROADS'] || departments[0]?.id;

    return {
      severity,
      priorityScore,
      suggestedDeptId,
      fraudRisk,
      duplicateDetected,
      confidence,
      analysisReason: reason
    };
  }
}
