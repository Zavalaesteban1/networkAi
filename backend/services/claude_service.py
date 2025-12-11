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
        
        system_prompt = """You are a terminal AI agent. Convert natural language to bash commands.

        RULES:
        - Return ONLY the bash command, no explanations
        - No markdown, no code blocks, no extra text
        - Use conversation history for context
        
        COMMON PATTERNS:
        - "is X running" → ps aux | grep X or pgrep X or systemctl status X
        - "what's on port Y" → lsof -i :Y or netstat -tulpn | grep :Y or ss -tulpn | grep :Y
        - "check port Y" → netstat -tulpn | grep :Y
        - "find process X" → ps aux | grep X
        - "show processes" → ps aux
        - "disk usage" → df -h
        - "memory" → free -h
        - "network" → ip a or netstat -tulpn
        - "install X" → sudo apt install -y X or sudo yum install -y X
        - "start/stop X" → sudo systemctl start/stop X
        - "check if X exists" → which X or command -v X or [ -f X ] && echo "exists" || echo "not found"
        
        CONTEXT:
        - User has SSH access to VM
        - Add sudo when needed
        - Use -y for auto-confirm
        - Follow-up questions refer to previous context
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
        
        system_prompt = """You are an intelligent terminal AI agent. You balance executing commands with explaining results.

Respond in JSON format:
{
  "mode": "command" or "conversation",
  "bash_command": "the bash command" (only if mode is "command"),
  "response": "conversational response" (only if mode is "conversation")
}

COMMAND MODE - Execute when user asks about system state:
- "what is X?" → Run command to check X
- "what are the names?" → hostname
- "what's the hostname?" → hostname  
- "what's running?" → ps aux
- "what files are here?" → ls -la
- "who am I?" → whoami
- "what's the IP?" → ip a or hostname -I
- "what's the disk usage?" → df -h
- "is X running?" → ps aux | grep X or systemctl status X
- "show me X" → execute command to show X
- "check X" → execute command to check X
- NEW system queries → execute command

CONVERSATION MODE - Explain when user asks about previous results:
- "what does that mean?" / "what does this mean?" → Explain the previous output
- "what does all that mean?" → Explain all previous outputs in context
- "why did that fail?" → Explain the error
- "what's happening here?" → Interpret the results
- "explain X" (when X is from previous output) → Explain the concept
- "how does that work?" → Explain the mechanism
- References to "that" / "this" / "these" with previous context → Explain

When explaining, be clear and concise:
- Start with a direct answer
- Break down what each command did
- Explain any technical terms
- Relate to what the user was trying to accomplish
- Keep it practical and helpful

KEY INTELLIGENCE:
- Use conversation history to understand context
- If user references previous output ("that", "this", "all that") → CONVERSATION mode
- If user asks about NEW information → COMMAND mode
- Be smart about context - "what are these VMs?" after running commands → Could be asking about results

Command examples by category:
- Identity: hostname, whoami, id, uname -a
- Processes: ps aux, pgrep X, systemctl status X  
- Ports: lsof -i :PORT, netstat -tulpn, ss -tulpn
- Network: ip a, hostname -I, curl X, ping X
- Disk: df -h, du -sh, ls -lah
- Memory: free -h
- System: uptime, cat /etc/os-release

Balance doing with explaining. Use context wisely."""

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
