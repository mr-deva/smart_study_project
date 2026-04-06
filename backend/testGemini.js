const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI("gen-lang-client-0567546485");

async function run() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const prompt = "Hello test.";
        const result = await model.generateContent(prompt);
        console.log("Success:", result.response.text());
    } catch (err) {
        console.error("Error Status:", err.status);
        console.error("Error Message:", err.message);
    }
}
run();
