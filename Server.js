import express from "express";
import multer from "multer";
import fs from "fs";
import cors from "cors";
import fetch from "node-fetch";

const app = express();
app.use(cors());

const upload = multer({ dest: "uploads/" });
const OPENAI_KEY = process.env.OPENAI_KEY;


app.post("/analyze", upload.array("images"), async (req, res) => {
  try {
    const files = req.files;
    const productInfo = req.body.info || "";

    // Build messages for OpenAI
    const messages = [];

    // System message: instructions for clean Lightspeed formatting
    messages.push({
      role: "system",
      content: `
Create a fun website description for each product.  Include a bit of trivia about the subject, and tie to a holiday if appropriate.  If measurements are given, convert to imperial measurements and generalize the amount (ex. 4.2 inches would be 'just over 4 inches').  About 2 paragraphs long with no HTML coding.  Try to avoid phrases like 'Did you know' or 'fun fact'.  Start each response with a Descriptive Name for the product(s) in Bold, and if you have enough information, end the response with 2-3 short informative bullet points.  Include dimensions in the bullet points if you can determine them.  If the product is a assortment sold separately, give a name for each version. If a size needs to be a part of the Product Name, it should end with the size preceded by a dash.  Also use words instead of symbols for sizes (inches instead of quotes)
		- Use proper bullet points (•) for lists
		- Use bold only where needed (like product names or key features)
		- Use clear headings (like Description:, Key Features:, Usage Instructions:) instead of Markdown 
      `
    });

    // User message: product info
    const userContent = [
      {
        type: "text",
        text: `Write a detailed product description for this product. ${productInfo}`
      }
    ];

    // Add images (as base64 URLs)
    for (let file of files) {
      const img = fs.readFileSync(file.path);
      userContent.push({
        type: "image_url",
        image_url: {
          url: `data:image/jpeg;base64,${img.toString("base64")}`
        }
      });
    }

    messages.push({
      role: "user",
      content: userContent
    });

    // Call OpenAI Responses API
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: messages,
        max_tokens: 600
      })
    });

    const data = await response.json();

    console.log("OPENAI RESPONSE:", JSON.stringify(data, null, 2));

    const text =
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content
        ? data.choices[0].message.content
        : "No response from AI.";

    res.json({ text });

  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
