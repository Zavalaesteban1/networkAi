import os
import paramiko
from dotenv import load_dotenv
from typing import Tuple


load_dotenv()

class SSHService:
    def __init__(self):
        self.host = os.getenv("SSH_HOST")
        self.port = int(os.getenv("SSH_PORT", 22))
        self.username = os.getenv("SSH_USERNAME")
        self.password = os.getenv("SSH_PASSWORD")
        self.key_path = os.getenv("SSH_KEY_PATH")
        self.client = None

    def connect(self):
        """Establish SSH connection to Azure VM"""
        try:
            self.client = paramiko.SSHClient()
            self.client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

            # Connect with password or key
            if self.key_path and os.path.exists(self.key_path):
                key = paramiko.RSAKey.from_private_key_file(self.key_path)
                self.client.connect(
                    hostname=self.host,
                    port=self.port,
                    username=self.username,
                    pkey=key,
                    timeout=10
                )
            else:
                self.client.connect(
                    hostname=self.host,
                    port=self.port,
                    username=self.username,
                    password=self.password,
                    timeout=10
                )

            return True
        except Exception as e:
            raise Exception(f"SSH connection failed: {str(e)}")

    def execute_command(self, command: str) -> Tuple[str, str]:
        """
        Execute bash command on remote VM
        Returns: (stdout, stderr)
        """
        # If SSH not configured, return mock response
        if not self.host:
            return f"Mock mode: Would execute: {command}\n(SSH not configured. Add SSH credentials to .env)", ""
        
        try:
            if not self.client:
                self.connect()

            # Execute command
            stdin, stdout, stderr = self.client.exec_command(command, timeout=30)

            # Get output
            output = stdout.read().decode('utf-8')
            error = stderr.read().decode('utf-8')

            return output, error

        except Exception as e:
            # Return friendly error message instead of crashing
            error_msg = f"SSH Error: {str(e)}\n\nCommand attempted: {command}\n\nPlease check your SSH configuration in .env"
            return "", error_msg

    def close(self):
        """Close SSH connection"""
        if self.client:
            self.client.close()
            self.client = None

    def test_connection(self) -> bool:
        """Test SSH connection"""
        try:
            self.connect()
            output, _ = self.execute_command("echo 'Connection successful'")
            self.close()
            return "Connection successful" in output
        except:
            return False

# Create singleton instance
ssh_service = SSHService()
