import os
import paramiko
from dotenv import load_dotenv
from typing import Tuple, Optional, Dict
from io import StringIO


load_dotenv()

class SSHService:
    def __init__(self):
        # Keep legacy env vars for backward compatibility
        self.default_host = os.getenv("SSH_HOST")
        self.default_port = int(os.getenv("SSH_PORT", 22))
        self.default_username = os.getenv("SSH_USERNAME")
        self.default_password = os.getenv("SSH_PASSWORD")
        self.default_key_path = os.getenv("SSH_KEY_PATH")
        self.client = None
        self.current_vm_name = None

    def connect(self, vm_config: Optional[Dict] = None):
        """
        Establish SSH connection to a VM
        Args:
            vm_config: Dict with keys: host, port, username, password (optional), ssh_key (optional)
                      If None, uses default env vars
        """
        try:
            # Use provided config or fall back to env vars
            if vm_config:
                host = vm_config.get('host')
                port = vm_config.get('port', 22)
                username = vm_config.get('username')
                password = vm_config.get('password')
                ssh_key = vm_config.get('ssh_key')
                self.current_vm_name = vm_config.get('name', host)
            else:
                host = self.default_host
                port = self.default_port
                username = self.default_username
                password = self.default_password
                ssh_key = None
                self.current_vm_name = "Default VM"
            
            if not host:
                raise Exception("No VM configuration provided")

            self.client = paramiko.SSHClient()
            self.client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

            # Connect with SSH key or password
            # Only try key auth if ssh_key is not None and not empty
            if ssh_key and ssh_key.strip():
                try:
                    # SSH key provided as string
                    key = paramiko.RSAKey.from_private_key(StringIO(ssh_key))
                    self.client.connect(
                        hostname=host,
                        port=port,
                        username=username,
                        pkey=key,
                        timeout=10,
                        look_for_keys=False,  # Don't look for other keys
                        allow_agent=False     # Don't use SSH agent
                    )
                except Exception as key_error:
                    # If key auth fails and we have a password, try password auth
                    if password:
                        self.client.connect(
                            hostname=host,
                            port=port,
                            username=username,
                            password=password,
                            timeout=10,
                            look_for_keys=False,
                            allow_agent=False
                        )
                    else:
                        raise key_error
            elif self.default_key_path and os.path.exists(self.default_key_path):
                # Use key file from env (backward compatibility)
                key = paramiko.RSAKey.from_private_key_file(self.default_key_path)
                self.client.connect(
                    hostname=host,
                    port=port,
                    username=username,
                    pkey=key,
                    timeout=10,
                    look_for_keys=False,
                    allow_agent=False
                )
            else:
                # Use password authentication only
                self.client.connect(
                    hostname=host,
                    port=port,
                    username=username,
                    password=password,
                    timeout=10,
                    look_for_keys=False,  # Don't look for SSH keys
                    allow_agent=False     # Don't use SSH agent
                )

            return True
        except Exception as e:
            raise Exception(f"SSH connection failed to {self.current_vm_name}: {str(e)}")

    def execute_command(self, command: str, vm_config: Optional[Dict] = None) -> Tuple[str, str]:
        """
        Execute bash command on remote VM
        Args:
            command: Bash command to execute
            vm_config: VM configuration dict (host, port, username, password/ssh_key)
        Returns: (stdout, stderr)
        """
        try:
            # Connect to the specified VM (or default)
            if not self.client:
                self.connect(vm_config)

            # Execute command
            stdin, stdout, stderr = self.client.exec_command(command, timeout=30)

            # Get output
            output = stdout.read().decode('utf-8')
            error = stderr.read().decode('utf-8')

            # Close connection after execution
            self.close()

            return output, error

        except Exception as e:
            # Return friendly error message
            vm_name = self.current_vm_name or "VM"
            error_msg = f"SSH Error on {vm_name}: {str(e)}\n\nCommand attempted: {command}"
            self.close()
            return "", error_msg

    def close(self):
        """Close SSH connection"""
        if self.client:
            self.client.close()
            self.client = None

    def test_connection(self, vm_config: Optional[Dict] = None) -> bool:
        """
        Test SSH connection to a VM
        Args:
            vm_config: VM configuration dict, or None for default VM
        """
        try:
            self.connect(vm_config)
            stdin, stdout, stderr = self.client.exec_command("echo 'Connection successful'", timeout=10)
            output = stdout.read().decode('utf-8')
            self.close()
            return "Connection successful" in output
        except Exception as e:
            self.close()
            return False

# Create singleton instance
ssh_service = SSHService()
