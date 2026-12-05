
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "AI service is not configured yet."
      });
    }

    const body = req.body || {};

    const problem = [
      body.issueLabel || body.issue || "",
      body.app ? `البرنامج: ${body.app}` : "",
      body.device ? `الجهاز: ${body.device}` : "",
      body.details ||
      body.problem ||
      body.prompt ||
      body.description ||
      body.text ||
      ""
    ]
      .filter(Boolean)
      .join("\n");

    if (!problem.trim()) {
      return res.status(400).json({
        error: "Please describe your editing problem."
      });
    }

    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "You are an expert assistant for video editors and content creators. Diagnose editing, rendering, missing media, and performance problems. Give clear, practical, safe step-by-step solutions. Respond in the user's language. Consider the selected editing application and device when provided. Never invent technical specifications."
            },
            {
              role: "user",
              content: String(problem)
            }
          ],
          temperature: 0.4
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "AI request failed."
      });
    }

    const result =
      data.choices?.[0]?.message?.content || "";

    if (!result) {
      return res.status(502).json({
        error: "The AI returned an empty response."
      });
    }

    return res.status(200).json({
      success: true,
      result,
      analysis: result
    });

  } catch (error) {
    console.error("Analysis API error:", error);

    return res.status(500).json({
      error: "Server error. Please try again."
    });
  }
}

// Problem Analyst API
