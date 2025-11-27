import os
from anthropic import Anthropic
from dotenv import load_dotenv

load_dotenv()

class ClaudeService:
    def __init__(self):
        self.client = Anthropic(api_key=os.getenv("CLAUDE_API_KEY"))
        self.model = "claude-sonnet-4-20250514"

    def translate_to_bash(self, natural_language: str, conversation_history: list = None) -> str:
        """
        Converts natural language command to bash command using Claude
        with conversation history for context
        
        Args:
            natural_language: The current user command
            conversation_history: List of previous messages in format:
                [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]
        """
        # If Claude API key not configured, return a mock response
        if not self.client:
            # Simple mock translation for testing
            if "disk" in natural_language.lower():
                return "df -h"
            elif "memory" in natural_language.lower():
                return "free -h"
            elif "process" in natural_language.lower():
                return "ps aux | head -20"
            else:
                return "echo 'Mock mode: Claude API not configured. Add CLAUDE_API_KEY to .env'"
        
        system_prompt = """You are a Linux bash command expert with conversation memory.
        Convert natural language requests into safe, correct bash commands.
        Use the conversation history to understand context and follow-up questions.

        Rules:
        - Only return the bash command, nothing else
        - No explanations, no markdown, no code blocks
        - Use safe, read-only commands when possible
        - For disk usage: use 'df -h'
        - For memory: use 'free -h'
        - For processes: use 'ps aux' or 'top -bn1'
        - For network: use 'ip a' or 'netstat'
        - For hostname: use 'hostname'
        - If request is unclear, return 'echo "Please clarify your request"'
        
        When user asks follow-up questions:
        - "what about X" means check X (based on previous command context)
        - "show me more" means expand the previous command
        - Use conversation context to understand references like "that", "it", "the vm"
        """

        try:
            # Build messages array with history
            messages = []
            
            # Add conversation history if provided
            if conversation_history:
                messages.extend(conversation_history)
            
            # Add current user message
            messages.append({"role": "user", "content": natural_language})

            message = self.client.messages.create(
                model=self.model,
                max_tokens=200,
                system=system_prompt,
                messages=messages
            )

            # Extract the bash command from response
            bash_command = message.content[0].text.strip()

            # Remove any accidental markdown formatting
            bash_command = bash_command.replace("```bash", "").replace("```", "").strip()

            return bash_command

        except Exception as e:
            raise Exception(f"Claude API error: {str(e)}")

    def test_connection(self) -> bool:
        """Test if Claude API is accessible"""
        try:
            self.translate_to_bash("test")
            return True
        except:
            return False

# Create singleton instance
claude_service = ClaudeService()
