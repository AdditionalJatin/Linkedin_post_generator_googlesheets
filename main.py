import os
import google.generativeai as genai
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Load environment variables (especially your API key)
load_dotenv()

# --- Configuration ---
# 1. Initialize FastAPI app
app = FastAPI(
    title="LinkedIn Post Generator API",
    description="Generates LinkedIn posts using Gemini 1.5 Flash."
)

# 2. Configure the Gemini API
try:
    # Get your API key from environment variables
    GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
    if not GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY not found in environment variables.")
        
    genai.configure(api_key=GEMINI_API_KEY)
    
    # Setup the model - using 1.5 Flash as requested
    generation_config = {
        "temperature": 0.8,
        "top_p": 1,
        "top_k": 1,
        "max_output_tokens": 2048, # 2048 tokens > 1300 chars
    }
    
    model = genai.GenerativeModel(
        model_name="gemini-2.5-flash",
        generation_config=generation_config,
    )

except Exception as e:
    print(f"Error initializing Gemini: {e}")
   

# --- Pydantic Models (Data Validation) ---
class PostRequest(BaseModel):
    """The request model for generating a post."""
    topic: str = Field(..., example="Using AI for supply chain optimization")
    # If 'tone' is not provided, it will default to "Professional"
    tone: str = Field(default="Professional", example="Witty")

class PostResponse(BaseModel):
    """The response model for a generated post."""
    draft: str
    char_count: int

# --- Helper Function (Prompt) ---
def create_linkedin_prompt(topic: str, tone: str) -> str:
    """Creates a high-quality prompt for the Gemini model."""
    
    # This prompt engineering is key to getting a good result.
    return f"""
    You are an expert LinkedIn copywriter. Your task is to generate a post.
    
    Guidelines:
    1.  The entire post must be 1300 characters or less.
    2.  Start with a short, engaging hook (1-2 lines) to stop scrolling.
    3.  The body should clearly explain the topic.
    4.  End with a simple call-to-action (CTA), like asking a question.
    5.  Include 3-5 relevant, non-spammy hashtags at the end.
    
    Topic: {topic}
    Tone: {tone}
    
    Return ONLY the generated text for the post. Do not include any other commentary.
    """

# --- API Endpoint ---
@app.post("/generate_post", response_model=PostResponse)
async def generate_post_endpoint(request: PostRequest):
    """
    Generates a LinkedIn post draft based on a topic and tone.
    """
    try:
        # Create the prompt
        prompt = create_linkedin_prompt(request.topic, request.tone)
        
        # Send the prompt to the Gemini model
        response = model.generate_content(prompt)
        
        generated_text = response.text.strip()
        char_count = len(generated_text)
        
        # Handle the 1300 character limit (though the prompt should handle it)
        if char_count > 1300:
            # Simple truncation if the model fails the length constraint
            generated_text = generated_text[:1300]
            char_count = 1300

        return PostResponse(draft=generated_text, char_count=char_count)

    except Exception as e:
        print(f"Error during post generation: {e}")
        raise HTTPException(
            status_code=500, 
            detail=f"An error occurred while generating the post: {str(e)}"
        )

# --- To run this app ---
# 1. Make sure you have a .env file with your GEMINI_API_KEY
# 2. In your terminal, run:
#    pip install fastapi uvicorn google-generativeai python-dotenv
# 3. Then run the server:
#    uvicorn main:app --reload
