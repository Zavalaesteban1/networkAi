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

    def intelligent_response(self, user_input: str, conversation_history: list = None, last_output: str = None) -> dict:
        """
        Intelligently decide if user wants to execute a command or have a conversation
        Returns: {
            "mode": "command" or "conversation",
            "bash_command": "..." (if mode is command),
            "response": "..." (if mode is conversation)
        }
        """
        if not self.client:
            return {"mode": "command", "bash_command": "echo 'Mock mode'"}
        
        system_prompt = """You are an intelligent AI assistant that helps users with both:
1. Executing Linux bash commands
2. Having conversations about the results and answering questions

Your task is to determine if the user wants to:
- EXECUTE a command (like "show disk usage", "list files", "check memory")
- HAVE A CONVERSATION (like "what does this mean?", "why is that high?", "explain this to me")

Respond in JSON format:
{
  "mode": "command" or "conversation",
  "bash_command": "the bash command" (only if mode is "command"),
  "response": "conversational response" (only if mode is "conversation")
}

Rules:
- If user asks to DO something or CHECK something → mode: "command"
- If user asks ABOUT something, WHY, WHAT, HOW, wants EXPLANATION → mode: "conversation"
- Questions like "what does this mean", "why", "how", "explain" → conversation
- Commands like "show", "check", "list", "display", "get" → command
- Follow-up questions about previous output → conversation
- Use conversation history to understand context

For commands:
- Use safe, read-only bash commands
- df -h for disk usage
- free -h for memory
- ps aux for processes
- hostname for system name

For conversations:
- Be helpful and explain things clearly
- Reference the previous command output if available
- Answer questions about the data shown
- Keep responses concise but informative"""

        try:
            messages = []
            
            # Add conversation history
            if conversation_history:
                messages.extend(conversation_history)
            
            # Add context about last output if available
            context = user_input
            if last_output:
                context = f"Previous command output:\n{last_output[:500]}\n\nUser question: {user_input}"
            
            messages.append({"role": "user", "content": context})

            message = self.client.messages.create(
                model=self.model,
                max_tokens=500,
                system=system_prompt,
                messages=messages
            )

            response_text = message.content[0].text.strip()
            
            # Parse JSON response
            import json
            # Remove markdown code blocks if present
            response_text = response_text.replace("```json", "").replace("```", "").strip()
            result = json.loads(response_text)
            
            # Clean bash command if present
            if result.get("bash_command"):
                result["bash_command"] = result["bash_command"].replace("```bash", "").replace("```", "").strip()
            
            return result

        except Exception as e:
            # Fallback to command mode if parsing fails
            return {"mode": "command", "bash_command": self.translate_to_bash(user_input, conversation_history)}

    def test_connection(self) -> bool:
        """Test if Claude API is accessible"""
        try:
            self.translate_to_bash("test")
            return True
        except:
            return False

# Create singleton instance
claude_service = ClaudeService()
